def test_defaulters_payment_and_bulk_reminder(client):
    res = client.get("/api/defaulters?class=UKG")
    assert res.status_code == 200
    items = res.get_json()["data"]
    assert any(d["id"] == "ADM-2026-101" for d in items)

    # Record partial offline payment for ADM-2026-101 (16500 -> 11500)
    pmt = client.post(
        "/api/payments/offline",
        json={"studentId": "ADM-2026-101", "amount": 5000, "method": "upi"},
    )
    assert pmt.status_code == 201
    assert pmt.get_json()["success"] is True

    ledger = client.get("/api/students/ADM-2026-101/ledger").get_json()
    assert ledger["totalDue"] == 11500
    assert ledger["totalPaid"] == 42500

    # Bulk reminder creates delivery log
    rem = client.post(
        "/api/reminders/bulk-send",
        json={
            "studentIds": ["ADM-2026-101"],
            "channels": ["whatsapp"],
            "template": "friendly_reminder",
        },
    )
    assert rem.status_code == 200
    assert rem.get_json()["sent"] == 1
