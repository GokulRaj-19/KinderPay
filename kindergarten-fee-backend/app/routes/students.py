import time
from datetime import date
from flask import Blueprint, jsonify, request
from sqlalchemy import or_
from ..extensions import db
from ..models import Student, Payment
from ..utils.validators import parse_iso_date, validate_student_payload

students_bp = Blueprint("students", __name__, url_prefix="/api/students")


def _derive_fee_status(outstanding, due_date_val):
    if outstanding <= 0:
        return "Paid", 0
    if due_date_val:
        delta = (date.today() - due_date_val).days
        if delta > 0:
            return "Overdue", delta
        if delta >= -7:
            return "Due Soon", 0
    return "Upcoming", 0


@students_bp.get("")
def list_students():
    query = Student.query
    cls = request.args.get("class")
    status = request.args.get("status")
    search = request.args.get("search")

    if cls:
        query = query.filter(Student.class_name == cls)
    if status:
        query = query.filter(Student.fee_status == status)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Student.name.ilike(like),
                Student.id.ilike(like),
                Student.parent_name.ilike(like),
            )
        )

    rows = query.order_by(Student.outstanding.desc(), Student.name.asc()).all()
    return jsonify({"data": [s.to_student_dict() for s in rows], "total": len(rows)})


@students_bp.get("/<student_id>")
def get_student(student_id):
    student = Student.query.get_or_404(student_id)
    return jsonify(student.to_student_dict())


@students_bp.post("")
def create_student():
    payload = request.get_json(silent=True) or {}
    errors = validate_student_payload(payload, partial=False)
    if errors:
        return jsonify({"error": ", ".join(errors)}), 400

    class_name = payload.get("class", "Pre-KG")
    default_annual = 42000 if class_name == "Pre-KG" else 48000 if class_name == "LKG" else 54000
    annual = max(0, int(payload["totalFeeAnnual"])) if payload.get("totalFeeAnnual") not in (None, "") else default_annual
    paid = max(0, int(payload.get("totalPaid") or 0))
    outstanding = (
        max(0, int(payload["outstanding"]))
        if payload.get("outstanding") not in (None, "")
        else max(0, annual - paid)
    )
    due_date_val = parse_iso_date(payload.get("dueDate"))
    fee_status, overdue_days = _derive_fee_status(outstanding, due_date_val)
    student_id = payload.get("id") or f"ADM-{date.today().year}-{Student.query.count() + 101:03d}"

    student = Student(
        id=student_id,
        name=payload["name"].strip(),
        class_name=class_name,
        section=payload.get("section", "A"),
        dob=parse_iso_date(payload.get("dob")),
        enrolled_on=parse_iso_date(payload.get("enrolledOn")) or date.today(),
        parent_name=payload["parentName"].strip(),
        parent_phone=payload["parentPhone"].strip(),
        parent_email=payload.get("parentEmail") or None,
        alternate_phone=payload.get("alternatePhone") or None,
        address=payload.get("address") or None,
        fee_status=fee_status,
        due_date=due_date_val,
        overdue_days=overdue_days,
        total_fee_annual=annual,
        total_paid=paid,
        outstanding=outstanding,
    )
    db.session.add(student)
    if paid > 0:
        db.session.add(
            Payment(
                txn_id=f"RCP-ADM-{int(time.time() * 1000)}",
                student_id=student.id,
                amount=paid,
                channel=str(payload.get("paymentChannel") or "Cash"),
                reference=payload.get("paymentReference") or "At Enrollment",
                note="Recorded during student creation",
                status="Success",
                paid_on=student.enrolled_on or date.today(),
            )
        )
    db.session.commit()
    return jsonify(student.to_student_dict()), 201


@students_bp.put("/<student_id>")
def update_student(student_id):
    student = Student.query.get_or_404(student_id)
    payload = request.get_json(silent=True) or {}
    errors = validate_student_payload(payload, partial=True)
    if errors:
        return jsonify({"error": ", ".join(errors)}), 400

    if "name" in payload:
        student.name = payload["name"].strip()
    if "class" in payload:
        student.class_name = payload["class"]
    if "section" in payload:
        student.section = payload["section"]
    if "dob" in payload:
        student.dob = parse_iso_date(payload["dob"])
    if "enrolledOn" in payload:
        student.enrolled_on = parse_iso_date(payload["enrolledOn"]) or student.enrolled_on
    if "parentName" in payload:
        student.parent_name = payload["parentName"].strip()
    if "parentPhone" in payload:
        student.parent_phone = payload["parentPhone"].strip()
    if "parentEmail" in payload:
        student.parent_email = payload["parentEmail"] or None
    if "alternatePhone" in payload:
        student.alternate_phone = payload["alternatePhone"] or None
    if "address" in payload:
        student.address = payload["address"] or None
    prev_paid = student.total_paid or 0
    if "dueDate" in payload:
        student.due_date = parse_iso_date(payload["dueDate"])
    if "totalFeeAnnual" in payload and payload["totalFeeAnnual"] not in (None, ""):
        student.total_fee_annual = max(0, int(payload["totalFeeAnnual"]))
    if "totalPaid" in payload and payload["totalPaid"] not in (None, ""):
        student.total_paid = max(0, int(payload["totalPaid"]))
    if "outstanding" in payload and payload["outstanding"] not in (None, ""):
        student.outstanding = max(0, int(payload["outstanding"]))
    elif "totalFeeAnnual" in payload or "totalPaid" in payload:
        student.outstanding = max(0, student.total_fee_annual - student.total_paid)
    student.fee_status, student.overdue_days = _derive_fee_status(
        student.outstanding, student.due_date
    )

    if student.total_paid > prev_paid:
        db.session.add(
            Payment(
                txn_id=f"RCP-UPD-{int(time.time() * 1000)}",
                student_id=student.id,
                amount=student.total_paid - prev_paid,
                channel=str(payload.get("paymentChannel") or "Cash"),
                reference=payload.get("paymentReference") or "Fee Update",
                note="Updated from Class Details",
                status="Success",
                paid_on=date.today(),
            )
        )

    db.session.commit()
    return jsonify(student.to_student_dict())


@students_bp.delete("/<student_id>")
def delete_student(student_id):
    student = Student.query.get_or_404(student_id)
    db.session.delete(student)
    db.session.commit()
    return jsonify({"success": True})
