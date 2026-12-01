import os
from datetime import date, datetime, timedelta, timezone

from app import create_app
from app.extensions import db
from app.models import (
    AutomationRule,
    DeliveryLog,
    FeeItem,
    Payment,
    Student,
)
from app.services.scheduler_service import (
    get_matching_students_for_rule,
    get_next_trigger_date_for_rule,
)
from config import Config


class LocalSampleConfig(Config):
    SQLALCHEMY_DATABASE_URI = "sqlite:///kinderpay_local.db"

# (id, name, class, section, dob, enrolled_on, parent, phone, email, status, annual, paid, due_offset_days)
FRESH_STUDENTS = [
    ("ADM-2026-101", "Aarav Deshmukh", "Pre-KG", "A", "2023-08-14", "2026-06-01", "Prashant Deshmukh", "9820110001", "prashant.d@example.com", "Overdue", 38000, 18000, -14),
    ("ADM-2026-102", "Ananya Nair", "Pre-KG", "A", "2023-09-22", "2026-06-01", "Deepa Nair", "9820110002", "deepa.nair@example.com", "Due Soon", 38000, 20000, 3),
    ("ADM-2026-103", "Rohan Kulkarni", "Pre-KG", "A", "2023-07-05", "2026-06-01", "Sneha Kulkarni", "9820110003", "sneha.k@example.com", "Paid", 38000, 38000, 20),
    ("ADM-2026-104", "Diya Patel", "Nursery", "A", "2023-02-11", "2026-06-01", "Kiran Patel", "9820110004", "kiran.patel@example.com", "Overdue", 42000, 12000, -9),
    ("ADM-2026-105", "Vihaan Verma", "Nursery", "A", "2023-03-19", "2026-06-01", "Neha Verma", "9820110005", "neha.verma@example.com", "Due Soon", 42000, 21000, 0),
    ("ADM-2026-106", "Meera Iyer", "Nursery", "B", "2023-04-28", "2026-06-01", "Suresh Iyer", "9820110006", "suresh.iyer@example.com", "Upcoming", 42000, 21000, 14),
    ("ADM-2026-107", "Kabir Malhotra", "Nursery", "B", "2023-01-16", "2026-06-01", "Pooja Malhotra", "9820110007", "pooja.m@example.com", "Paid", 42000, 42000, 25),
    ("ADM-2026-108", "Saanvi Reddy", "LKG", "A", "2022-05-09", "2026-06-01", "Karthik Reddy", "9820110008", "karthik.r@example.com", "Overdue", 48000, 24000, -7),
    ("ADM-2026-109", "Reyansh Gupta", "LKG", "A", "2022-06-21", "2026-06-01", "Anjali Gupta", "9820110009", "anjali.g@example.com", "Due Soon", 48000, 32000, 5),
    ("ADM-2026-110", "Myra Joshi", "LKG", "B", "2022-08-03", "2026-06-01", "Vikram Joshi", "9820110010", "vikram.j@example.com", "Overdue", 48000, 0, -5),
    ("ADM-2026-111", "Ishaan Chatterjee", "LKG", "B", "2022-10-12", "2026-06-01", "Ritu Chatterjee", "9820110011", "ritu.c@example.com", "Upcoming", 48000, 24000, 18),
    ("ADM-2026-112", "Kiara Bansal", "UKG", "A", "2021-04-17", "2026-06-01", "Rohan Bansal", "9820110012", "rohan.b@example.com", "Overdue", 54000, 27000, -21),
    ("ADM-2026-113", "Advait Menon", "UKG", "A", "2021-07-29", "2026-06-01", "Divya Menon", "9820110013", "divya.m@example.com", "Due Soon", 54000, 36000, 4),
    ("ADM-2026-114", "Tara Kapoor", "UKG", "B", "2021-09-08", "2026-06-01", "Nikhil Kapoor", "9820110014", "nikhil.k@example.com", "Upcoming", 54000, 30000, 22),
    ("ADM-2025-201", "Arjun Bhatia", "UKG", "A", "2021-05-15", "2025-06-01", "Simran Bhatia", "9820110015", "simran.b@example.com", "Overdue", 50000, 35000, -3),
    ("ADM-2025-202", "Nisha Krishnan", "LKG", "A", "2022-03-27", "2025-06-01", "Arvind Krishnan", "9820110016", "arvind.k@example.com", "Paid", 46000, 46000, 15),
]

PAYMENT_MODES = ["UPI", "Cash", "Bank Transfer", "Cheque", "Card"]


def main():
    os.environ.setdefault("DISABLE_SQLALCHEMY_CEXT", "1")
    app = create_app(LocalSampleConfig)
    today = date.today()
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    with app.app_context():
        # Clear every existing sample record cleanly
        DeliveryLog.query.delete()
        Payment.query.delete()
        FeeItem.query.delete()
        Student.query.delete()
        db.session.commit()

        for idx, row in enumerate(FRESH_STUDENTS):
            (
                sid, name, cls, sec, dob_str, enrolled_str,
                parent, phone, email, status, annual, paid, due_offset,
            ) = row

            outstanding = max(0, annual - paid)
            due_date = today + timedelta(days=due_offset)
            overdue_days = max(0, -due_offset) if outstanding > 0 else 0

            st = Student(
                id=sid,
                name=name,
                class_name=cls,
                section=sec,
                dob=date.fromisoformat(dob_str),
                enrolled_on=date.fromisoformat(enrolled_str),
                parent_name=parent,
                parent_phone=phone,
                parent_email=email,
                address=f"{10 + idx}, Lakeview Enclave",
                fee_status=status,
                total_fee_annual=annual,
                total_paid=paid,
                outstanding=outstanding,
                due_date=due_date,
                overdue_days=overdue_days,
                last_reminder_sent=(
                    today - timedelta(days=1) if status in ("Overdue", "Due Soon") else None
                ),
                last_reminder_channel=(
                    "WhatsApp, Email" if status in ("Overdue", "Due Soon") else None
                ),
            )
            db.session.add(st)

            term1 = annual // 2
            term2 = annual - term1
            t1_paid = min(paid, term1)
            t2_paid = max(0, paid - term1)
            db.session.add(
                FeeItem(
                    student_id=sid,
                    term="Term 1",
                    description="Tuition & Activity Fee (Term 1)",
                    amount=term1,
                    paid=t1_paid,
                    status="Paid" if t1_paid >= term1 else status,
                    paid_on=today - timedelta(days=45) if t1_paid > 0 else None,
                )
            )
            db.session.add(
                FeeItem(
                    student_id=sid,
                    term="Term 2",
                    description="Tuition & Activity Fee (Term 2)",
                    amount=term2,
                    paid=t2_paid,
                    status="Paid" if t2_paid >= term2 else status,
                    paid_on=today - timedelta(days=10) if t2_paid > 0 else None,
                )
            )

            if paid > 0:
                ch = PAYMENT_MODES[idx % len(PAYMENT_MODES)]
                if paid > term1:
                    # Split into 2 installments so By Student (Installments) view shows multi-installment history
                    db.session.add(
                        Payment(
                            txn_id=f"RCP-2026-{200 + idx}A",
                            student_id=sid,
                            amount=term1,
                            channel="UPI",
                            reference=f"UPI-{3000 + idx}",
                            note="Term 1 installment",
                            status="Success",
                            paid_on=today - timedelta(days=45 + (idx % 10)),
                        )
                    )
                    db.session.add(
                        Payment(
                            txn_id=f"RCP-2026-{200 + idx}B",
                            student_id=sid,
                            amount=paid - term1,
                            channel=ch,
                            reference=None if ch == "Cash" else f"{ch[:3].upper()}-{4000 + idx}",
                            note=f"Term 2 {ch} payment",
                            status="Success",
                            paid_on=today - timedelta(days=(idx % 14) + 1),
                        )
                    )
                else:
                    db.session.add(
                        Payment(
                            txn_id=f"RCP-2026-{200 + idx}",
                            student_id=sid,
                            amount=paid,
                            channel=ch,
                            reference=None if ch == "Cash" else f"{ch[:3].upper()}-{5000 + idx}",
                            note=f"{ch} fee payment",
                            status="Success",
                            paid_on=today - timedelta(days=(idx % 20) + 1),
                        )
                    )

        # Seed delivery logs across all 4 rules, 3 channels, and 4 statuses
        logs = [
            ("log-fresh-1", "Daily Overdue Reminder", "Aarav Deshmukh (ADM-2026-101)", "Prashant Deshmukh", "WhatsApp", "Delivered", "Dear Prashant Deshmukh, fee of ₹20,000 for Aarav Deshmukh (Pre-KG-A) is overdue."),
            ("log-fresh-2", "Daily Overdue Reminder", "Aarav Deshmukh (ADM-2026-101)", "Prashant Deshmukh", "Email", "Delivered", "Dear Prashant Deshmukh, fee of ₹20,000 for Aarav Deshmukh (Pre-KG-A) is overdue."),
            ("log-fresh-3", "3-Day Pre-Due Reminder", "Ananya Nair (ADM-2026-102)", "Deepa Nair", "SMS", "Sent", "Dear Deepa Nair, Fee of Rs.18,000 for Ananya Nair is due in 3 days."),
            ("log-fresh-4", "Due Date Alert", "Vihaan Verma (ADM-2026-105)", "Neha Verma", "Email", "Queued", "Dear Neha Verma, the fee of ₹21,000 for Vihaan Verma is due TODAY."),
            ("log-fresh-5", "5-Day Pre-Due Reminder", "Reyansh Gupta (ADM-2026-109)", "Anjali Gupta", "SMS", "Queued", "Dear Anjali Gupta, Fee of Rs.16,000 for Reyansh Gupta is due in 5 days."),
            ("log-fresh-6", "Daily Overdue Reminder", "Myra Joshi (ADM-2026-110)", "Vikram Joshi", "Email", "Failed", "Dear Vikram Joshi, the fee of ₹48,000 for Myra Joshi (LKG-B) is overdue."),
            ("log-fresh-7", "Daily Overdue Reminder", "Kiara Bansal (ADM-2026-112)", "Rohan Bansal", "WhatsApp", "Delivered", "Dear Rohan Bansal, the fee of ₹27,000 for Kiara Bansal (UKG-A) is overdue."),
            ("log-fresh-8", "Daily Overdue Reminder", "Arjun Bhatia (ADM-2025-201)", "Simran Bhatia", "SMS", "Delivered", "URGENT: Fee of Rs.15,000 for Arjun Bhatia is overdue."),
        ]
        for lid, rule, st_label, parent, ch, status, preview in logs:
            db.session.add(
                DeliveryLog(
                    id=lid,
                    rule=rule,
                    student=st_label,
                    parent=parent,
                    channel=ch,
                    sent_at=now - timedelta(minutes=20),
                    status=status,
                    message_preview=preview,
                )
            )

        # Refresh AutomationRule targeted counts & next_run dates against the fresh dataset
        all_defaulters = Student.query.filter(Student.outstanding > 0).all()
        for rule in AutomationRule.query.all():
            matched = get_matching_students_for_rule(rule, all_defaulters, today)
            rule.students_targeted = len(matched)
            rule.next_run = get_next_trigger_date_for_rule(rule, all_defaulters, today)

        db.session.commit()
        print(
            "Seeded fresh dataset -> Students:",
            Student.query.count(),
            "Payments:",
            Payment.query.count(),
            "Logs:",
            DeliveryLog.query.count(),
        )


if __name__ == "__main__":
    main()
