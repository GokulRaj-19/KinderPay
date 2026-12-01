import os
from datetime import date, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from ..extensions import db
from ..models import AutomationRule, Student
from .reminder_service import dispatch_reminders

scheduler = BackgroundScheduler()
DAILY_REMINDER_HOUR = int(os.getenv("AUTOMATION_RUN_HOUR", "9"))
DAILY_REMINDER_MINUTE = int(os.getenv("AUTOMATION_RUN_MINUTE", "0"))


def _rule_offset_days(rule):
    t = (rule.trigger or "").lower()
    if "5 days before" in t:
        return 5
    if "3 days before" in t:
        return 3
    if "on due date" in t:
        return 0
    return None  # Daily overdue


def get_matching_students_for_rule(rule, students, today=None):
    today = today or date.today()
    offset = _rule_offset_days(rule)
    matched = []
    for s in students:
        if (s.outstanding or 0) <= 0 or not s.due_date:
            continue
        days_left = (s.due_date - today).days
        if offset is None:
            if days_left < 0:
                matched.append(s)
        elif days_left == offset:
            matched.append(s)
    return matched


def get_next_trigger_date_for_rule(rule, students, today=None):
    today = today or date.today()
    if rule.status != "Active":
        return None
    offset = _rule_offset_days(rule)
    upcoming_dates = []
    for s in students:
        if (s.outstanding or 0) <= 0 or not s.due_date:
            continue
        if offset is None:
            trigger_dt = today if s.due_date < today else s.due_date + timedelta(days=1)
        else:
            trigger_dt = s.due_date - timedelta(days=offset)
        if trigger_dt >= today:
            upcoming_dates.append(trigger_dt)
    return min(upcoming_dates) if upcoming_dates else None


def run_active_rules(app):
    with app.app_context():
        today = date.today()
        active_rules = AutomationRule.query.filter_by(status="Active").all()
        defaulters = Student.query.filter(Student.outstanding > 0).all()
        if not defaulters:
            return
        for rule in active_rules:
            matched = get_matching_students_for_rule(rule, defaulters, today)
            if not matched:
                continue
            dispatch_reminders(
                student_ids=[s.id for s in matched],
                channels=rule.channels or ["WhatsApp"],
                template_id=rule.template,
                rule_name=rule.name,
            )
            rule.last_run = today
            rule.students_targeted = len(matched)
            rule.next_run = get_next_trigger_date_for_rule(rule, defaulters, today)
        db.session.commit()


def init_scheduler(app):
    if not app.config.get("ENABLE_SCHEDULER"):
        return
    # Avoid starting duplicate schedulers in Flask's debug reloader parent process
    if app.debug and os.environ.get("WERKZEUG_RUN_MAIN") not in ("true", None):
        return
    if not scheduler.running:
        scheduler.add_job(
            func=lambda: run_active_rules(app),
            trigger="cron",
            hour=DAILY_REMINDER_HOUR,
            minute=DAILY_REMINDER_MINUTE,
            misfire_grace_time=3600,
            id="daily_reminder_dispatch",
            replace_existing=True,
        )
        scheduler.start()
