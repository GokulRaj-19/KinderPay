import time
from datetime import date
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import AutomationRule, MessageTemplate, DeliveryLog, Student
from ..services.scheduler_service import (
    get_matching_students_for_rule,
    get_next_trigger_date_for_rule,
)

automation_bp = Blueprint("automation", __name__, url_prefix="/api/automation")


def _parse_date(val):
    if not val:
        return None
    try:
        return date.fromisoformat(val)
    except ValueError:
        return None


@automation_bp.get("/rules")
def list_rules():
    today = date.today()
    rules = AutomationRule.query.order_by(AutomationRule.id.asc()).all()
    defaulters = Student.query.filter(Student.outstanding > 0).all()
    result = []
    for r in rules:
        data = r.to_dict()
        matched_today = get_matching_students_for_rule(r, defaulters, today)
        next_dt = get_next_trigger_date_for_rule(r, defaulters, today)
        data["studentsTargeted"] = len(matched_today)
        data["nextRun"] = next_dt.isoformat() if next_dt else None
        result.append(data)
    return jsonify(result)


@automation_bp.post("/rules")
def create_rule():
    payload = request.get_json(silent=True) or {}
    if not payload.get("name") or not payload.get("trigger"):
        return jsonify({"error": "name and trigger are required"}), 400

    rule = AutomationRule(
        id=f"rule-{int(time.time() * 1000)}",
        name=payload["name"].strip(),
        trigger=payload["trigger"].strip(),
        channels=payload.get("channels", ["WhatsApp"]),
        template=payload.get("template", "friendly_reminder"),
        status=payload.get("status", "Active"),
        students_targeted=int(payload.get("studentsTargeted", 0)),
        last_run=_parse_date(payload.get("lastRun")),
        next_run=_parse_date(payload.get("nextRun")),
    )
    db.session.add(rule)
    db.session.commit()
    return jsonify(rule.to_dict()), 201


@automation_bp.put("/rules/<rule_id>")
def update_rule(rule_id):
    rule = AutomationRule.query.get_or_404(rule_id)
    payload = request.get_json(silent=True) or {}

    if "name" in payload:
        rule.name = payload["name"].strip()
    if "trigger" in payload:
        rule.trigger = payload["trigger"].strip()
    if "channels" in payload:
        rule.channels = payload["channels"]
    if "status" in payload:
        rule.status = payload["status"]
    if "studentsTargeted" in payload:
        rule.students_targeted = int(payload["studentsTargeted"])
    if "lastRun" in payload:
        rule.last_run = _parse_date(payload["lastRun"])
    if "nextRun" in payload:
        rule.next_run = _parse_date(payload["nextRun"])

    db.session.commit()
    return jsonify(rule.to_dict())


@automation_bp.patch("/rules/<rule_id>")
def toggle_rule(rule_id):
    rule = AutomationRule.query.get_or_404(rule_id)
    payload = request.get_json(silent=True) or {}
    if "status" in payload:
        rule.status = payload["status"]
    db.session.commit()
    return jsonify({"id": rule.id, "status": rule.status})


@automation_bp.delete("/rules/<rule_id>")
def delete_rule(rule_id):
    rule = AutomationRule.query.get_or_404(rule_id)
    db.session.delete(rule)
    db.session.commit()
    return jsonify({"success": True})


@automation_bp.get("/templates")
def list_templates():
    templates = MessageTemplate.query.all()
    return jsonify({t.id: t.to_dict() for t in templates})


@automation_bp.post("/templates")
def create_template():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Template name is required"}), 400

    tmpl_id = f"tmpl-{int(time.time() * 1000)}"
    default_msg = "Dear {parent_name}, the fee of ₹{amount} for {student_name} ({class}) is due on {due_date}. - Sunshine Kindergarten"
    email_obj = payload.get("email") if isinstance(payload.get("email"), dict) else {}
    tmpl = MessageTemplate(
        id=tmpl_id,
        name=name,
        whatsapp=payload.get("whatsapp") or default_msg,
        sms=payload.get("sms") or default_msg,
        email_subject=email_obj.get("subject") or f"Fee Reminder — {{student_name}}",
        email_body=email_obj.get("body") or (payload.get("email") if isinstance(payload.get("email"), str) else default_msg),
    )
    db.session.add(tmpl)
    db.session.commit()
    return jsonify(tmpl.to_dict()), 201


@automation_bp.put("/templates/<template_id>")
def update_template(template_id):
    tmpl = MessageTemplate.query.get_or_404(template_id)
    payload = request.get_json(silent=True) or {}

    if "name" in payload and payload["name"].strip():
        tmpl.name = payload["name"].strip()
    if "whatsapp" in payload:
        tmpl.whatsapp = payload["whatsapp"]
    if "sms" in payload:
        tmpl.sms = payload["sms"]
    if "email" in payload:
        if isinstance(payload["email"], dict):
            tmpl.email_subject = payload["email"].get("subject", tmpl.email_subject)
            tmpl.email_body = payload["email"].get("body", tmpl.email_body)
        else:
            tmpl.email_body = payload["email"]

    db.session.commit()
    return jsonify(tmpl.to_dict())


@automation_bp.delete("/templates/<template_id>")
def delete_template(template_id):
    if MessageTemplate.query.count() <= 1:
        return jsonify({"error": "At least one template is required"}), 400
    tmpl = MessageTemplate.query.get_or_404(template_id)
    db.session.delete(tmpl)
    db.session.commit()
    return jsonify({"success": True})


@automation_bp.get("/logs")
def list_delivery_logs():
    logs = DeliveryLog.query.order_by(DeliveryLog.sent_at.desc()).all()
    return jsonify({"data": [l.to_dict() for l in logs], "total": len(logs)})
