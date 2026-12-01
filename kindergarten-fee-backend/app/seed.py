from datetime import date
from .extensions import db
from .models import (
    AdminUser,
    AutomationRule,
    MessageTemplate,
    SchoolSetting,
)


def seed_database():
    if not AdminUser.query.filter_by(email="admin@kinderpay.in").first():
        admin = AdminUser(
            email="admin@kinderpay.in",
            name="Principal Admin",
            role="Principal",
        )
        admin.set_password("Admin@123")
        db.session.add(admin)

    if not SchoolSetting.query.first():
        db.session.add(SchoolSetting(academic_year="2026-27"))

    if not AutomationRule.query.first():
        db.session.add_all([
            AutomationRule(
                id="rule-001",
                name="5-Day Pre-Due Reminder",
                trigger="5 days before due date",
                channels=["WhatsApp", "SMS", "Email"],
                template="friendly_reminder",
                status="Active",
                students_targeted=0,
                last_run=date(2026, 11, 25),
                next_run=date(2026, 12, 1),
            ),
            AutomationRule(
                id="rule-002",
                name="3-Day Pre-Due Reminder",
                trigger="3 days before due date",
                channels=["WhatsApp", "SMS", "Email"],
                template="friendly_reminder",
                status="Active",
                students_targeted=0,
                last_run=date(2026, 11, 26),
                next_run=date(2026, 12, 2),
            ),
            AutomationRule(
                id="rule-003",
                name="Due Date Alert",
                trigger="On due date",
                channels=["WhatsApp", "SMS", "Email"],
                template="due_today",
                status="Active",
                students_targeted=0,
                last_run=date(2026, 11, 27),
                next_run=date(2026, 12, 3),
            ),
            AutomationRule(
                id="rule-004",
                name="Daily Overdue Reminder",
                trigger="Every day (overdue)",
                channels=["WhatsApp", "SMS", "Email"],
                template="due_today",
                status="Active",
                students_targeted=0,
                last_run=date(2026, 11, 28),
                next_run=date(2026, 12, 1),
            ),
        ])

    default_templates = [
        MessageTemplate(
            id="friendly_reminder",
            name="Friendly Reminder",
            whatsapp="Dear {parent_name},\n\nThis is a friendly reminder that the fee of *₹{amount}* for {student_name} ({class}) is due on *{due_date}*.\n\nThank you,\nSunshine Kindergarten",
            sms="Dear {parent_name}, Fee of Rs.{amount} for {student_name} due on {due_date}. - Sunshine Kindergarten",
            email_subject="Fee Due Reminder — {student_name}",
            email_body="Dear {parent_name},\n\nThe fee of ₹{amount} for {student_name} ({class}) is due on {due_date}.\n\nRegards,\nSunshine Kindergarten",
        ),
        MessageTemplate(
            id="due_today",
            name="Due Today Alert",
            whatsapp="Dear {parent_name},\n\nThe fee of *₹{amount}* for {student_name} is *due TODAY*.\n\nThank you,\nSunshine Kindergarten",
            sms="URGENT: Fee of Rs.{amount} for {student_name} is DUE TODAY. - Sunshine Kindergarten",
            email_subject="ACTION REQUIRED: Fee Due Today — {student_name}",
            email_body="Dear {parent_name},\n\nThe fee of ₹{amount} for {student_name} is due today.",
        ),
        MessageTemplate(
            id="gentle_followup",
            name="Gentle Follow-up",
            whatsapp="Hello {parent_name},\n\nThis is a gentle follow-up regarding the pending fee of *₹{amount}* for {student_name} ({class}), due on *{due_date}*.\n\nPlease let us know if you need any assistance.\nSunshine Kindergarten",
            sms="Hello {parent_name}, gentle follow-up for pending fee of Rs.{amount} for {student_name} due {due_date}. - Sunshine Kindergarten",
            email_subject="Gentle Fee Follow-up — {student_name}",
            email_body="Dear {parent_name},\n\nThis is a gentle follow-up regarding the pending fee of ₹{amount} for {student_name} ({class}), due on {due_date}.\n\nRegards,\nSunshine Kindergarten",
        ),
        MessageTemplate(
            id="escalation",
            name="Escalation Notice",
            whatsapp="IMPORTANT NOTICE: Dear {parent_name},\n\nThe fee of *₹{amount}* for {student_name} ({class}) has been overdue since *{due_date}*. Kindly clear the dues at the earliest.\n\nSunshine Kindergarten",
            sms="IMPORTANT: Fee of Rs.{amount} for {student_name} is overdue since {due_date}. Please pay immediately. - Sunshine Kindergarten",
            email_subject="OVERDUE NOTICE: Pending Fee — {student_name}",
            email_body="Dear {parent_name},\n\nThe fee of ₹{amount} for {student_name} ({class}) has been overdue since {due_date}. Kindly clear the dues immediately.\n\nRegards,\nSunshine Kindergarten",
        ),
    ]
    for tmpl in default_templates:
        if not MessageTemplate.query.get(tmpl.id):
            db.session.add(tmpl)

    db.session.commit()
