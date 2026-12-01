from flask import Blueprint, jsonify, request
from sqlalchemy import or_
from ..extensions import db
from ..models import Student, FeeItem, Payment
from ..services.payment_service import record_offline_payment
from ..services.reminder_service import dispatch_reminders
from ..utils.validators import parse_iso_date

defaulters_bp = Blueprint("defaulters", __name__, url_prefix="/api")


@defaulters_bp.get("/defaulters")
def list_defaulters():
    query = Student.query.filter(Student.outstanding > 0)
    cls = request.args.get("class")
    section = request.args.get("section")
    status = request.args.get("status")
    search = request.args.get("search")

    if cls:
        query = query.filter(Student.class_name == cls)
    if section:
        query = query.filter(Student.section == section)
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

    rows = query.order_by(Student.overdue_days.desc()).all()
    return jsonify({"data": [s.to_defaulter_dict() for s in rows], "total": len(rows)})


@defaulters_bp.put("/defaulters/<student_id>")
def update_defaulter(student_id):
    student = Student.query.get_or_404(student_id)
    payload = request.get_json(silent=True) or {}

    if "amountDue" in payload:
        student.outstanding = max(0, int(payload["amountDue"]))
        student.total_paid = max(0, (student.total_fee_annual or 0) - student.outstanding)
    if "dueDate" in payload:
        student.due_date = parse_iso_date(payload["dueDate"])
    if "status" in payload:
        student.fee_status = payload["status"]
    if student.outstanding == 0:
        student.fee_status = "Paid"
        student.overdue_days = 0
    if "parentPhone" in payload:
        student.parent_phone = payload["parentPhone"].strip()

    db.session.commit()
    return jsonify(student.to_defaulter_dict())


@defaulters_bp.get("/students/<student_id>/ledger")
def get_student_ledger(student_id):
    student = Student.query.get_or_404(student_id)
    fees = FeeItem.query.filter_by(student_id=student.id).all()
    payments = Payment.query.filter_by(student_id=student.id).order_by(Payment.paid_on.desc()).all()

    fee_list = [f.to_dict() for f in fees]
    if not fee_list:
        fee_list = [
            {
                "term": "Term 1",
                "description": "Tuition Fee",
                "amount": student.total_paid,
                "paid": student.total_paid,
                "status": "Paid",
                "paidOn": student.enrolled_on.isoformat() if student.enrolled_on else None,
            },
            {
                "term": "Term 2",
                "description": "Tuition & Activity Fee",
                "amount": student.outstanding,
                "paid": 0,
                "status": student.fee_status,
                "paidOn": None,
            },
        ]

    return jsonify(
        {
            "studentName": student.name,
            "class": f"{student.class_name} {student.section}",
            "admissionId": student.id,
            "academic": "2024-25",
            "fees": fee_list,
            "totalDue": student.outstanding,
            "totalPaid": student.total_paid,
            "payments": [p.to_dict() for p in payments],
        }
    )


@defaulters_bp.post("/reminders/send")
@defaulters_bp.post("/reminders/bulk-send")
def send_reminders():
    payload = request.get_json(silent=True) or {}
    student_ids = payload.get("studentIds") or ([payload["studentId"]] if payload.get("studentId") else [])
    if not student_ids:
        return jsonify({"error": "studentIds is required"}), 400

    result = dispatch_reminders(
        student_ids=student_ids,
        channels=payload.get("channels") or ["whatsapp"],
        template_id=payload.get("template", "friendly_reminder"),
        custom_note=payload.get("customNote", ""),
    )
    return jsonify(result)


@defaulters_bp.post("/payments/offline")
def create_offline_payment():
    payload = request.get_json(silent=True) or {}
    result, error = record_offline_payment(payload)
    if error:
        code = 404 if error == "Student not found" else 400
        return jsonify({"error": error}), code
    return jsonify(result), 201
