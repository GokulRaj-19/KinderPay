def test_automation_rules_templates_and_settings(client):
    # Create rule
    created = client.post(
        "/api/automation/rules",
        json={
            "name": "5-Day Reminder",
            "trigger": "5 days before due date",
            "channels": ["WhatsApp", "Email"],
            "studentsTargeted": 20,
            "status": "Active",
        },
    )
    assert created.status_code == 201
    rule = created.get_json()

    # Toggle rule
    toggled = client.patch(f"/api/automation/rules/{rule['id']}", json={"status": "Paused"})
    assert toggled.status_code == 200
    assert toggled.get_json()["status"] == "Paused"

    # Update template
    tmpl = client.put("/api/automation/templates/friendly_reminder", json={"sms": "Updated SMS"})
    assert tmpl.status_code == 200
    assert tmpl.get_json()["sms"] == "Updated SMS"

    # Settings & classes
    settings = client.put("/api/settings", json={"classes": ["Pre-KG", "LKG", "UKG", "Nursery"]})
    assert settings.status_code == 200
    assert "Nursery" in settings.get_json()["classes"]

    # Delete rule
    deleted = client.delete(f"/api/automation/rules/{rule['id']}")
    assert deleted.status_code == 200
