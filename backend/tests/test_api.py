from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    with TestClient(app) as test_client:
        response = test_client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


def test_demo_login():
    with TestClient(app) as test_client:
        response = test_client.post("/api/auth/login", json={
            "email": "demo@scamshield.local",
            "password": "Demo@12345",
        })
        assert response.status_code == 200
        assert response.json()["access_token"]


def test_live_analysis_does_not_add_detection_history():
    with TestClient(app) as test_client:
        login = test_client.post("/api/auth/login", json={
            "email": "demo@scamshield.local",
            "password": "Demo@12345",
        })
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        before = test_client.get("/api/history", headers=headers).json()
        response = test_client.post("/api/analyze", headers=headers, json={
            "transcript": "I am calling from the CBI. You will be arrested. Do not tell anyone. Transfer money now.",
            "persist": False,
        })
        after = test_client.get("/api/history", headers=headers).json()

        assert response.status_code == 200
        assert response.json()["risk_level"] == "CRITICAL"
        assert "record_id" not in response.json()
        assert len(after) == len(before)
