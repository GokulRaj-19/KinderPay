from collections import defaultdict
from datetime import date, datetime
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Student, Payment, DeliveryLog

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


def _academic_year_for(d: date | None) -> str | None:
    if not d:
        return None
    start_year = d.year if d.month >= 4 else d.year - 1
    return f"{start_year}-{str(start_year + 1)[-2:]}"


def _year_bounds(year_str: str):
    if not year_str or year_str == "All":
        return None, None
    try:
        start_yr = int(year_str.split("-")[0])
        return date(start_yr, 4, 1), date(start_yr + 1, 3, 31)
    except (ValueError, IndexError):
        return None, None


def _shift_month(ref: date, offset: int) -> tuple[int, int]:
    idx = (ref.year * 12 + (ref.month - 1)) + offset
    return idx // 12, (idx % 12) + 1


@dashboard_bp.get("/summary")
def dashboard_summary():
    year_filter = (request.args.get("year") or "All").strip()
    class_filter = (request.args.get("class") or "All").strip()
    search_filter = (request.args.get("search") or "").strip().lower()
    status_filter = (request.args.get("status") or "all").strip().lower()
    try:
        months_count = max(3, min(12, int(request.args.get("months") or 6)))
    except (TypeError, ValueError):
        months_count = 6

    all_students = Student.query.all()
    available_years = sorted(
        {ay for s in all_students if (ay := _academic_year_for(s.enrolled_on))},
        reverse=True,
    )
    available_classes = sorted({s.class_name for s in all_students if s.class_name})

    student_q = Student.query
    start_d, end_d = _year_bounds(year_filter)
    if start_d and end_d:
        student_q = student_q.filter(
            Student.enrolled_on >= start_d, Student.enrolled_on <= end_d
        )

    students_for_year = student_q.all()
    if search_filter:
        students_for_year = [
            s
            for s in students_for_year
            if search_filter in (s.name or "").lower()
            or search_filter in (s.id or "").lower()
            or search_filter in (s.parent_name or "").lower()
        ]

    # Compute static class-wise breakdown across all classes for the active year/search
    class_map = {}
    for s in students_for_year:
        entry = class_map.setdefault(
            s.class_name,
            {
                "class": s.class_name,
                "students": 0,
                "totalFee": 0,
                "collected": 0,
                "outstanding": 0,
                "defaulters": 0,
            },
        )
        entry["students"] += 1
        entry["totalFee"] += int(s.total_fee_annual or 0)
        entry["collected"] += int(s.total_paid or 0)
        entry["outstanding"] += int(s.outstanding or 0)
        if (s.outstanding or 0) > 0:
            entry["defaulters"] += 1

    class_breakdown = []
    for item in sorted(class_map.values(), key=lambda c: c["class"]):
        billed = item["collected"] + item["outstanding"]
        item["collectionPct"] = (
            round((item["collected"] / billed) * 100, 2) if billed > 0 else 0
        )
        class_breakdown.append(item)

    students = students_for_year
    if class_filter and class_filter != "All":
        students = [s for s in students if s.class_name == class_filter]

    # Compute status distribution before applying status_filter so donut stays informative
    paid_students = sum(1 for s in students if (s.outstanding or 0) <= 0)
    outstanding_students = len(students) - paid_students
    paid_pct = round((paid_students / len(students)) * 100, 2) if students else 0
    outstanding_pct = round(100 - paid_pct, 2) if students else 0

    if status_filter == "paid":
        students = [s for s in students if (s.outstanding or 0) <= 0]
    elif status_filter == "outstanding":
        students = [s for s in students if (s.outstanding or 0) > 0]

    student_ids = {s.id for s in students}

    total_students = len(students)
    total_annual_fees = sum(int(s.total_fee_annual or 0) for s in students)
    total_collected = sum(int(s.total_paid or 0) for s in students)
    total_outstanding = sum(int(s.outstanding or 0) for s in students)
    total_billed = total_collected + total_outstanding
    collection_rate = (
        round((total_collected / total_billed) * 100, 2) if total_billed > 0 else 0
    )
    outstanding_rate = round(100 - collection_rate, 2) if total_billed > 0 else 0

    overdue_students = [s for s in students if (s.outstanding or 0) > 0 and s.fee_status == "Overdue"]
    due_soon_students = [s for s in students if (s.outstanding or 0) > 0 and s.fee_status == "Due Soon"]

    # Monthly collection & due trend (configurable 3/6/12 months up to today)
    today = date.today()
    month_keys = [_shift_month(today, offset) for offset in range(-(months_count - 1), 1)]
    collected_by_ym = defaultdict(int)
    due_by_ym = defaultdict(int)

    payments = (
        Payment.query.filter(Payment.student_id.in_(student_ids)).all()
        if student_ids
        else []
    )
    for p in payments:
        if p.paid_on:
            collected_by_ym[(p.paid_on.year, p.paid_on.month)] += int(p.amount or 0)

    due_dates_map = defaultdict(lambda: {"count": 0, "amount": 0, "students": []})
    for s in students:
        if (s.outstanding or 0) > 0 and s.due_date:
            due_by_ym[(s.due_date.year, s.due_date.month)] += int(s.outstanding or 0)
            iso = s.due_date.isoformat()
            due_dates_map[iso]["count"] += 1
            due_dates_map[iso]["amount"] += int(s.outstanding or 0)
            due_dates_map[iso]["students"].append(
                {
                    "id": s.id,
                    "name": s.name,
                    "class": s.class_name,
                    "amountDue": int(s.outstanding or 0),
                }
            )

    monthly_trend = []
    for yr, mo in month_keys:
        label = date(yr, mo, 1).strftime("%b-%y")
        monthly_trend.append(
            {
                "month": label,
                "collected": collected_by_ym.get((yr, mo), 0),
                "due": due_by_ym.get((yr, mo), 0),
            }
        )

    # Defaulters list (top 5 by overdue days & outstanding)
    defaulters = sorted(
        [s for s in students if (s.outstanding or 0) > 0],
        key=lambda s: (s.overdue_days or 0, s.outstanding or 0),
        reverse=True,
    )

    # Delivery logs summary
    logs = DeliveryLog.query.all()
    queued_count = sum(1 for l in logs if (l.status or "").lower() == "queued")
    overdue_reminders = sum(
        1 for l in logs if "overdue" in (l.rule or "").lower()
    )
    due_soon_reminders = sum(
        1 for l in logs if "due" in (l.rule or "").lower() and "overdue" not in (l.rule or "").lower()
    )

    return jsonify(
        {
            "filters": {
                "year": year_filter,
                "class": class_filter,
                "search": search_filter,
                "availableYears": available_years,
                "availableClasses": available_classes,
            },
            "kpi": {
                "totalStudents": total_students,
                "totalAnnualFees": total_annual_fees,
                "totalCollected": total_collected,
                "totalOutstanding": total_outstanding,
                "collectionRate": collection_rate,
                "outstandingRate": outstanding_rate,
                "defaultersCount": outstanding_students,
                "overdueCount": len(overdue_students),
                "dueSoonCount": len(due_soon_students),
                "remindersToday": len(logs),
                "queuedCount": queued_count,
            },
            "monthlyTrend": monthly_trend,
            "statusDistribution": {
                "totalStudents": paid_students + outstanding_students,
                "paidCount": paid_students,
                "outstandingCount": outstanding_students,
                "paidPct": paid_pct,
                "outstandingPct": outstanding_pct,
            },
            "dueDates": [
                {
                    "date": k,
                    "count": v["count"],
                    "amount": v["amount"],
                    "students": v["students"],
                }
                for k, v in sorted(due_dates_map.items())
            ],
            "classBreakdown": class_breakdown,
            "priorityDefaulters": [
                {
                    "id": s.id,
                    "name": s.name,
                    "class": s.class_name,
                    "section": s.section,
                    "overdueDays": s.overdue_days,
                    "amountDue": s.outstanding,
                    "dueDate": s.due_date.isoformat() if s.due_date else None,
                    "status": s.fee_status,
                    "parentName": s.parent_name,
                    "parentPhone": s.parent_phone,
                }
                for s in defaulters[:5]
            ],
            "remindersSummary": {
                "overdueReminders": overdue_reminders or len(overdue_students),
                "dueSoonReminders": due_soon_reminders or len(due_soon_students),
                "totalRemindersSent": len(logs),
                "queuedCount": queued_count,
            },
        }
    )
