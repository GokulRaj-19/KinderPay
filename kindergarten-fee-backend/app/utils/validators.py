import re
from datetime import date

PHONE_RE = re.compile(r"^\d{10}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def parse_iso_date(val):
    if not val:
        return None
    try:
        return date.fromisoformat(val)
    except ValueError:
        return None


def validate_student_payload(payload: dict, partial: bool = False):
    errors = []
    if not partial or "name" in payload:
        if not str(payload.get("name", "")).strip():
            errors.append("name is required")
    if not partial or "parentName" in payload:
        if not str(payload.get("parentName", "")).strip():
            errors.append("parentName is required")
    if not partial or "parentPhone" in payload:
        phone = str(payload.get("parentPhone", "")).strip()
        if not PHONE_RE.match(phone):
            errors.append("parentPhone must be a valid 10-digit number")
    if payload.get("parentEmail"):
        if not EMAIL_RE.match(str(payload["parentEmail"]).strip()):
            errors.append("parentEmail is invalid")
    return errors
