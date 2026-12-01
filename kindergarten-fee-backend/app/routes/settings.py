from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import SchoolSetting

settings_bp = Blueprint("settings", __name__, url_prefix="/api/settings")


def _get_or_create_setting():
    setting = SchoolSetting.query.first()
    if not setting:
        setting = SchoolSetting()
        db.session.add(setting)
        db.session.commit()
    return setting


@settings_bp.get("")
def get_settings():
    return jsonify(_get_or_create_setting().to_dict())


@settings_bp.put("")
def update_settings():
    setting = _get_or_create_setting()
    payload = request.get_json(silent=True) or {}

    if "schoolName" in payload:
        setting.school_name = str(payload["schoolName"]).strip() or setting.school_name
    if "academicYear" in payload:
        setting.academic_year = str(payload["academicYear"]).strip() or setting.academic_year
    if "graceDays" in payload:
        setting.grace_days = max(0, int(payload["graceDays"]))
    if "defaultLateFee" in payload:
        setting.default_late_fee = max(0, int(payload["defaultLateFee"]))
    if "classes" in payload and isinstance(payload["classes"], list):
        cleaned = [str(c).strip() for c in payload["classes"] if str(c).strip()]
        if cleaned:
            setting.classes = list(dict.fromkeys(cleaned))

    db.session.commit()
    return jsonify(setting.to_dict())
