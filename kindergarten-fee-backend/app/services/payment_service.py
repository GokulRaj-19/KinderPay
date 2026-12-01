import time
from datetime import date
from ..extensions import db
from ..models import Student, Payment
from ..utils.validators import parse_iso_date


def record_offline_payment(payload: dict):
    student = Student.query.get(payload.get("studentId"))
    if not student:
        return None, "Student not found"

    try:
        amount = int(payload.get("amount", 0))
    except (TypeError, ValueError):
        return None, "Invalid amount"

    if amount <= 0:
        return None, "Amount must be greater than 0"

    method = str(payload.get("channel") or payload.get("method") or "Cash").strip()
    paid_on = parse_iso_date(payload.get("paidOn") or payload.get("paymentDate")) or date.today()
    txn_id = f"RCP-{int(time.time() * 1000)}"

    payment = Payment(
        txn_id=txn_id,
        student_id=student.id,
        amount=amount,
        channel=method,
        reference=payload.get("reference"),
        note=payload.get("note"),
        status="Success",
        paid_on=paid_on,
    )
    db.session.add(payment)

    student.total_paid += amount
    student.outstanding = max(0, student.outstanding - amount)
    if student.outstanding == 0:
        student.fee_status = "Paid"
        student.overdue_days = 0

    db.session.commit()
    return {"success": True, "receiptId": txn_id}, None
