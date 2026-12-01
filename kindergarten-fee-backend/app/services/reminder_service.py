import base64
import json
import os
import queue
import smtplib
import threading
import time
import urllib.parse
import urllib.request
from datetime import date, datetime
from email.message import EmailMessage
from flask import current_app
from ..extensions import db
from ..models import Student, MessageTemplate, DeliveryLog

EMAIL_RATE_LIMIT_SECONDS = int(os.getenv("EMAIL_RATE_LIMIT_SECONDS", "60"))
SMS_RATE_LIMIT_SECONDS = int(os.getenv("SMS_RATE_LIMIT_SECONDS", "60"))


class _ChannelPacer:
    """Thread-safe per-channel rate-limited queue (1 message per interval)."""

    def __init__(self, rate_limit_seconds: int, send_fn):
        self.rate_limit_seconds = rate_limit_seconds
        self.send_fn = send_fn
        self._queue: "queue.Queue[tuple]" = queue.Queue()
        self._lock = threading.Lock()
        self._started = False
        self._last_sent_at = 0.0

    def should_pace(self, rule_name: str, batch_size: int) -> bool:
        return rule_name != "Manual" or batch_size > 1 or self._last_sent_at > 0

    def mark_sent(self):
        self._last_sent_at = time.monotonic()

    def _worker_loop(self):
        while True:
            app, log_id, send_args = self._queue.get()
            try:
                if self._last_sent_at > 0:
                    elapsed = time.monotonic() - self._last_sent_at
                    wait_for = self.rate_limit_seconds - elapsed
                    if wait_for > 0:
                        time.sleep(wait_for)

                try:
                    ok, status_label = self.send_fn(*send_args)
                except Exception:
                    ok, status_label = False, "Failed"

                self._last_sent_at = time.monotonic()

                with app.app_context():
                    log = DeliveryLog.query.get(log_id)
                    if log:
                        log.status = status_label if ok else "Failed"
                        log.sent_at = datetime.utcnow()
                        db.session.commit()
            finally:
                self._queue.task_done()

    def enqueue(self, app, log_id: str, *send_args):
        with self._lock:
            if not self._started:
                t = threading.Thread(target=self._worker_loop, daemon=True)
                t.start()
                self._started = True
        self._queue.put((app, log_id, send_args))


def _normalize_channel(channel: str) -> str:
    c = (channel or "whatsapp").strip().lower()
    if c == "sms":
        return "SMS"
    if c == "email":
        return "Email"
    return "WhatsApp"


def _format_e164(phone: str, default_cc: str = "91") -> str:
    digits = "".join(ch for ch in str(phone or "") if ch.isdigit())
    if len(digits) == 10:
        return f"{default_cc}{digits}"
    return digits


def _render_template(body: str, student: Student, custom_note: str = "") -> str:
    rendered = (
        (body or "Dear {parent_name}, fee of ₹{amount} for {student_name} is due.")
        .replace("{parent_name}", student.parent_name)
        .replace("{student_name}", student.name)
        .replace("{class}", f"{student.class_name}-{student.section}")
        .replace("{amount}", f"{student.outstanding:,}")
        .replace("{due_date}", student.due_date.isoformat() if student.due_date else "soon")
        .replace("{payment_link}", f"https://kinderpay.in/pay/{student.id}")
    )
    if custom_note:
        rendered = f"{rendered}\n\nNote: {custom_note.strip()}"
    return rendered


def _send_email(to_email: str, subject: str, body: str) -> tuple[bool, str]:
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()

    if not smtp_user or not smtp_pass:
        return True, "Sent"  # Dry-run when SMTP credentials are not configured
    if not to_email:
        return False, "Failed"

    msg = EmailMessage()
    msg["From"] = smtp_user
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)
    return True, "Delivered"


def _send_whatsapp(phone: str, student: Student, body: str) -> tuple[bool, str]:
    token = os.getenv("WHATSAPP_API_TOKEN", "").strip()
    phone_number_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "").strip()
    template_name = os.getenv("WHATSAPP_TEMPLATE_NAME", "").strip()

    if not token or not phone_number_id:
        return True, "Sent"  # Dry-run when WhatsApp Cloud API credentials are not set

    to_number = _format_e164(phone)
    url = f"https://graph.facebook.com/v19.0/{phone_number_id}/messages"

    if template_name:
        template_obj = {
            "name": template_name,
            "language": {"code": "en_US" if template_name == "hello_world" else "en"},
        }
        if template_name != "hello_world":
            template_obj["components"] = [
                {
                    "type": "body",
                    "parameters": [
                        {"type": "text", "text": student.parent_name},
                        {"type": "text", "text": f"{student.outstanding:,}"},
                        {"type": "text", "text": student.name},
                        {"type": "text", "text": student.due_date.isoformat() if student.due_date else "soon"},
                    ],
                }
            ]
        payload = {
            "messaging_product": "whatsapp",
            "to": to_number,
            "type": "template",
            "template": template_obj,
        }
    else:
        payload = {
            "messaging_product": "whatsapp",
            "to": to_number,
            "type": "text",
            "text": {"body": body},
        }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return 200 <= resp.status < 300, "Delivered"


def _send_sms(phone: str, body: str) -> tuple[bool, str]:
    textbee_key = os.getenv("TEXTBEE_API_KEY", "").strip()
    textbee_device = os.getenv("TEXTBEE_DEVICE_ID", "").strip()
    sid = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
    auth_token = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
    from_num = os.getenv("TWILIO_FROM_NUMBER", "").strip()
    msg91_key = os.getenv("MSG91_AUTH_KEY", "").strip()
    msg91_tmpl = os.getenv("MSG91_TEMPLATE_ID", "").strip()

    to_number = f"+{_format_e164(phone)}"

    if textbee_key and textbee_device:
        url = f"https://api.textbee.dev/api/v1/gateway/devices/{textbee_device}/send-sms"
        payload = {"recipients": [to_number], "message": body}
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"x-api-key": textbee_key, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return 200 <= resp.status < 300, "Delivered"

    if sid and auth_token and from_num:
        url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
        data = urllib.parse.urlencode({"To": to_number, "From": from_num, "Body": body}).encode("utf-8")
        creds = base64.b64encode(f"{sid}:{auth_token}".encode("utf-8")).decode("ascii")
        req = urllib.request.Request(
            url,
            data=data,
            headers={"Authorization": f"Basic {creds}"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return 200 <= resp.status < 300, "Delivered"

    if msg91_key and msg91_tmpl:
        url = "https://control.msg91.com/api/v5/flow/"
        payload = {
            "template_id": msg91_tmpl,
            "short_url": "0",
            "recipients": [{"mobiles": _format_e164(phone), "var": body[:120]}],
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"authkey": msg91_key, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return 200 <= resp.status < 300, "Delivered"

    return True, "Sent"  # Dry-run when SMS credentials are not configured


_email_pacer = _ChannelPacer(EMAIL_RATE_LIMIT_SECONDS, _send_email)
_sms_pacer = _ChannelPacer(SMS_RATE_LIMIT_SECONDS, _send_sms)


def dispatch_reminders(student_ids: list, channels: list, template_id: str, custom_note: str = "", rule_name: str = "Manual"):
    tmpl = MessageTemplate.query.get(template_id)
    today = date.today()
    now = datetime.utcnow()
    sent_count = 0
    failed_count = 0

    app_obj = current_app._get_current_object()
    queued_jobs = []

    for sid in student_ids:
        student = Student.query.get(sid)
        if not student:
            continue

        norm_channels = [_normalize_channel(c) for c in (channels or ["whatsapp"])]
        channel_summary = ", ".join(dict.fromkeys(norm_channels))[:30]
        student_had_success = False

        for ch in (channels or ["whatsapp"]):
            norm_ch = _normalize_channel(ch)
            raw_body = ""
            subject = f"Fee Reminder — {student.name}"

            if tmpl:
                if norm_ch == "SMS":
                    raw_body = tmpl.sms
                elif norm_ch == "Email":
                    raw_body = tmpl.email_body
                    subject = _render_template(tmpl.email_subject or subject, student)
                else:
                    raw_body = tmpl.whatsapp

            rendered = _render_template(raw_body, student, custom_note)
            ok = False
            status_label = "Failed"
            queued_job = None

            try:
                if current_app.config.get("TESTING"):
                    ok, status_label = True, "Sent"
                elif norm_ch in ("Email", "SMS"):
                    recipient = student.parent_email if norm_ch == "Email" else student.parent_phone
                    pacer = _email_pacer if norm_ch == "Email" else _sms_pacer
                    send_args = (recipient, subject, rendered) if norm_ch == "Email" else (recipient, rendered)
                    if not recipient:
                        ok, status_label = False, "Failed"
                    elif pacer.should_pace(rule_name, len(student_ids)):
                        # Pace emails and SMS at 1 per minute (one by one) to prevent spam flagging
                        ok, status_label = True, "Queued"
                        queued_job = (pacer, send_args)
                    else:
                        ok, status_label = pacer.send_fn(*send_args)
                        if ok:
                            pacer.mark_sent()
                else:
                    ok, status_label = _send_whatsapp(student.parent_phone, student, rendered)
            except Exception:
                ok = False
                status_label = "Failed"

            if ok:
                student_had_success = True
            else:
                failed_count += 1

            log_id = f"log-{int(time.time() * 1000)}-{sent_count}-{norm_ch[:2]}"
            log = DeliveryLog(
                id=log_id,
                rule=rule_name,
                student=f"{student.name} ({student.id})",
                parent=student.parent_name,
                channel=norm_ch,
                sent_at=now,
                status=status_label,
                message_preview=rendered[:220],
            )
            db.session.add(log)
            if queued_job is not None:
                pacer, send_args = queued_job
                queued_jobs.append((pacer, log_id, send_args))

        if student_had_success:
            student.last_reminder_sent = today
            student.last_reminder_channel = channel_summary
            sent_count += 1

    db.session.commit()
    for pacer, log_id, send_args in queued_jobs:
        pacer.enqueue(app_obj, log_id, *send_args)

    return {"success": True, "sent": sent_count, "failed": failed_count}
