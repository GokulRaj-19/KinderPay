def test_health_and_login(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"

    login_res = client.post(
        "/api/auth/login",
        json={"email": "admin@kinderpay.in", "password": "Admin@123"},
    )
    assert login_res.status_code == 200
    data = login_res.get_json()
    assert "accessToken" in data
    assert data["user"]["email"] == "admin@kinderpay.in"


def test_student_crud_and_validation(client):
    # Invalid phone rejected
    bad = client.post(
        "/api/students",
        json={"name": "Test Kid", "parentName": "Test Parent", "parentPhone": "123"},
    )
    assert bad.status_code == 400

    # Create student
    created = client.post(
        "/api/students",
        json={
            "name": "Ananya Iyer",
            "class": "LKG",
            "section": "B",
            "parentName": "Karthik Iyer",
            "parentPhone": "9876543255",
            "parentEmail": "karthik@email.com",
        },
    )
    assert created.status_code == 201
    student = created.get_json()
    assert student["name"] == "Ananya Iyer"
    assert student["totalFeeAnnual"] == 48000

    # Update student
    upd = client.put(f"/api/students/{student['id']}", json={"section": "C"})
    assert upd.status_code == 200
    assert upd.get_json()["section"] == "C"

    # Delete student
    deleted = client.delete(f"/api/students/{student['id']}")
    assert deleted.status_code == 200
    assert deleted.get_json()["success"] is True
