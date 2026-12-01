from datetime import datetime, date
from sqlalchemy.dialects.postgresql import JSONB
from werkzeug.security import generate_password_hash, check_password_hash
from .extensions import db

JSONType = db.JSON().with_variant(JSONB, "postgresql")


class AdminUser(db.Model):
    __tablename__ = "admin_users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(40), nullable=False, default="Principal")
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
        }


class Student(db.Model):
    __tablename__ = "students"

    id = db.Column(db.String(32), primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    class_name = db.Column("class", db.String(40), nullable=False, index=True)
    section = db.Column(db.String(10), nullable=False, default="A")
    dob = db.Column(db.Date, nullable=True)
    enrolled_on = db.Column(db.Date, nullable=False, default=date.today)

    parent_name = db.Column(db.String(150), nullable=False)
    parent_phone = db.Column(db.String(20), nullable=False)
    parent_email = db.Column(db.String(150), nullable=True)
    alternate_phone = db.Column(db.String(20), nullable=True)
    address = db.Column(db.Text, nullable=True)

    fee_status = db.Column(db.String(30), nullable=False, default="Upcoming", index=True)
    total_fee_annual = db.Column(db.Integer, nullable=False, default=48000)
    total_paid = db.Column(db.Integer, nullable=False, default=0)
    outstanding = db.Column(db.Integer, nullable=False, default=48000)

    due_date = db.Column(db.Date, nullable=True)
    overdue_days = db.Column(db.Integer, nullable=False, default=0)
    last_reminder_sent = db.Column(db.Date, nullable=True)
    last_reminder_channel = db.Column(db.String(30), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    fee_items = db.relationship("FeeItem", backref="student", cascade="all, delete-orphan", lazy=True)
    payments = db.relationship("Payment", backref="student", cascade="all, delete-orphan", lazy=True)

    def to_student_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "class": self.class_name,
            "section": self.section,
            "dob": self.dob.isoformat() if self.dob else None,
            "enrolledOn": self.enrolled_on.isoformat() if self.enrolled_on else None,
            "parentName": self.parent_name,
            "parentPhone": self.parent_phone,
            "parentEmail": self.parent_email,
            "alternatePhone": self.alternate_phone,
            "address": self.address,
            "feeStatus": self.fee_status,
            "dueDate": self.due_date.isoformat() if self.due_date else None,
            "totalFeeAnnual": self.total_fee_annual,
            "totalPaid": self.total_paid,
            "outstanding": self.outstanding,
        }

    def to_defaulter_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "class": self.class_name,
            "section": self.section,
            "parentName": self.parent_name,
            "parentPhone": self.parent_phone,
            "parentEmail": self.parent_email,
            "amountDue": self.outstanding,
            "dueDate": self.due_date.isoformat() if self.due_date else None,
            "overdueDays": self.overdue_days,
            "status": self.fee_status,
            "lastReminderSent": self.last_reminder_sent.isoformat() if self.last_reminder_sent else None,
            "lastReminderChannel": self.last_reminder_channel,
        }


class FeeItem(db.Model):
    __tablename__ = "fee_items"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.String(32), db.ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    term = db.Column(db.String(40), nullable=False)
    description = db.Column(db.String(150), nullable=False)
    amount = db.Column(db.Integer, nullable=False)
    paid = db.Column(db.Integer, nullable=False, default=0)
    status = db.Column(db.String(30), nullable=False, default="Upcoming")
    paid_on = db.Column(db.Date, nullable=True)

    def to_dict(self):
        return {
            "term": self.term,
            "description": self.description,
            "amount": self.amount,
            "paid": self.paid,
            "status": self.status,
            "paidOn": self.paid_on.isoformat() if self.paid_on else None,
        }


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    txn_id = db.Column(db.String(64), unique=True, nullable=False)
    student_id = db.Column(db.String(32), db.ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = db.Column(db.Integer, nullable=False)
    channel = db.Column(db.String(40), nullable=False)
    reference = db.Column(db.String(100), nullable=True)
    note = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(30), nullable=False, default="Success")
    paid_on = db.Column(db.Date, nullable=False, default=date.today)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def to_dict(self):
        return {
            "txnId": self.txn_id,
            "date": self.paid_on.isoformat() if self.paid_on else None,
            "amount": self.amount,
            "channel": self.channel,
            "status": self.status,
        }


class AutomationRule(db.Model):
    __tablename__ = "automation_rules"

    id = db.Column(db.String(40), primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    trigger = db.Column(db.String(150), nullable=False)
    channels = db.Column(JSONType, nullable=False, default=list)
    template = db.Column(db.String(60), nullable=False, default="friendly_reminder")
    status = db.Column(db.String(20), nullable=False, default="Active")
    students_targeted = db.Column(db.Integer, nullable=False, default=0)
    last_run = db.Column(db.Date, nullable=True)
    next_run = db.Column(db.Date, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "trigger": self.trigger,
            "channels": self.channels or [],
            "template": self.template,
            "status": self.status,
            "studentsTargeted": self.students_targeted,
            "lastRun": self.last_run.isoformat() if self.last_run else None,
            "nextRun": self.next_run.isoformat() if self.next_run else None,
        }


class MessageTemplate(db.Model):
    __tablename__ = "message_templates"

    id = db.Column(db.String(60), primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    whatsapp = db.Column(db.Text, nullable=False, default="")
    sms = db.Column(db.Text, nullable=False, default="")
    email_subject = db.Column(db.String(200), nullable=False, default="")
    email_body = db.Column(db.Text, nullable=False, default="")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "whatsapp": self.whatsapp,
            "sms": self.sms,
            "email": {
                "subject": self.email_subject,
                "body": self.email_body,
            },
        }


class DeliveryLog(db.Model):
    __tablename__ = "delivery_logs"

    id = db.Column(db.String(40), primary_key=True)
    rule = db.Column(db.String(150), nullable=False)
    student = db.Column(db.String(180), nullable=False)
    parent = db.Column(db.String(150), nullable=False)
    channel = db.Column(db.String(30), nullable=False)
    sent_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    status = db.Column(db.String(30), nullable=False, default="Sent")
    message_preview = db.Column(db.Text, nullable=False, default="")

    def to_dict(self):
        return {
            "id": self.id,
            "rule": self.rule,
            "student": self.student,
            "parent": self.parent,
            "channel": self.channel,
            "sentAt": self.sent_at.strftime("%Y-%m-%d %H:%M"),
            "status": self.status,
            "messagePreview": self.message_preview,
        }


class SchoolSetting(db.Model):
    __tablename__ = "school_settings"

    id = db.Column(db.Integer, primary_key=True)
    school_name = db.Column(db.String(150), nullable=False, default="Sunshine Kindergarten")
    academic_year = db.Column(db.String(30), nullable=False, default="2024-25")
    grace_days = db.Column(db.Integer, nullable=False, default=5)
    default_late_fee = db.Column(db.Integer, nullable=False, default=500)
    classes = db.Column(JSONType, nullable=False, default=lambda: ["Pre-KG", "LKG", "UKG"])

    def to_dict(self):
        return {
            "schoolName": self.school_name,
            "academicYear": self.academic_year,
            "graceDays": self.grace_days,
            "defaultLateFee": self.default_late_fee,
            "classes": self.classes or ["Pre-KG", "LKG", "UKG"],
        }
