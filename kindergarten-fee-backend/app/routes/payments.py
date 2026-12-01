from flask import Blueprint, jsonify, request
from sqlalchemy import or_
from ..extensions import db
from ..models import Payment, Student
from ..routes.students import _derive_fee_status
from ..utils.validators import parse_iso_date

payments_bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@payments_bp.get("")
def list_payments():
    query = db.session.query(Payment, Student).join(
        Student, Payment.student_id == Student.id
    )

    cls = request.args.get("class")
    section = request.args.get("section")
    channel = request.args.get("channel")
    search = request.args.get("search")

    if cls:
        query = query.filter(Student.class_name == cls)
    if section:
        query = query.filter(Student.section == section)
    if channel:
        query = query.filter(Payment.channel == channel)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Student.name.ilike(like),
                Student.id.ilike(like),
                Student.parent_name.ilike(like),
                Payment.txn_id.ilike(like),
                Payment.reference.ilike(like),
            )
        )

    rows = query.order_by(Payment.paid_on.desc(), Payment.id.desc()).all()
    data = []
    for p, s in rows:
        data.append(
            {
                "id": p.id,
                "txnId": p.txn_id,
                "studentId": s.id,
                "studentName": s.name,
                "class": s.class_name,
                "section": s.section,
                "parentName": s.parent_name,
                "enrolledOn": s.enrolled_on.isoformat() if s.enrolled_on else None,
                "amount": p.amount,
                "channel": p.channel,
                "reference": p.reference or "",
                "note": p.note or "",
                "status": p.status,
                "date": p.paid_on.isoformat() if p.paid_on else None,
            }
        )

    return jsonify(
        {
            "data": data,
            "total": len(data),
            "totalCollected": sum(item["amount"] for item in data),
        }
    )


@payments_bp.put("/<txn_id>")
def update_payment(txn_id):
    payment = Payment.query.filter_by(txn_id=txn_id).first_or_404()
    student = Student.query.get(payment.student_id)
    payload = request.get_json(silent=True) or {}

    old_amount = payment.amount or 0
    if "amount" in payload and payload["amount"] not in (None, ""):
        try:
            new_amount = int(payload["amount"])
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid amount"}), 400
        if new_amount <= 0:
            return jsonify({"error": "Amount must be greater than 0"}), 400
        payment.amount = new_amount

    if "channel" in payload and payload["channel"]:
        payment.channel = str(payload["channel"]).strip()
    if "reference" in payload:
        payment.reference = (payload["reference"] or "").strip() or None
    if "note" in payload:
        payment.note = (payload["note"] or "").strip() or None
    if "paidOn" in payload:
        parsed = parse_iso_date(payload["paidOn"])
        if parsed:
            payment.paid_on = parsed
    if "status" in payload and payload["status"]:
        payment.status = str(payload["status"]).strip()

    if student:
        delta = (payment.amount or 0) - old_amount
        student.total_paid = max(0, (student.total_paid or 0) + delta)
        student.outstanding = max(
            0, (student.total_fee_annual or 0) - student.total_paid
        )
        student.fee_status, student.overdue_days = _derive_fee_status(
            student.outstanding, student.due_date
        )

    db.session.commit()
    return jsonify({"success": True, "txnId": payment.txn_id})


@payments_bp.delete("/<txn_id>")
def delete_payment(txn_id):
    payment = Payment.query.filter_by(txn_id=txn_id).first_or_404()
    student = Student.query.get(payment.student_id)
    amount = payment.amount

    db.session.delete(payment)

    if student:
        student.total_paid = max(0, (student.total_paid or 0) - amount)
        student.outstanding = max(0, (student.total_fee_annual or 0) - student.total_paid)
        student.fee_status, student.overdue_days = _derive_fee_status(
            student.outstanding, student.due_date
        )

    db.session.commit()
    return jsonify({"success": True})
