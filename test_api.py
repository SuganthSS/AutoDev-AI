import requests
import json

BASE_URL = "http://localhost:8000"

def test_health():
    r = requests.get(f"{BASE_URL}/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"
    print("✅ Health check passed")

def test_register():
    r = requests.post(f"{BASE_URL}/api/auth/register", json={
        "email": "test@autodev.ai",
        "password": "testpass123"
    })
    assert r.status_code == 200, f"Register failed: {r.text}"
    token = r.json()["access_token"]
    print(f"✅ Registration passed, token: {token[:20]}...")
    return token

def test_login(token_from_register=None):
    r = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "test@autodev.ai",
        "password": "testpass123"
    })
    assert r.status_code == 200, f"Login failed: {r.text}"
    token = r.json()["access_token"]
    print(f"✅ Login passed")
    return token

def test_create_project(token):
    headers = {"Authorization": f"Bearer {token}"}
    r = requests.post(f"{BASE_URL}/api/projects/", 
        headers=headers,
        json={
            "name": "Test Project",
            "description": "A test project",
            "language": "python",
            "requirements": "A simple hello world program"
        }
    )
    assert r.status_code == 200, f"Create project failed: {r.text}"
    project_id = r.json()["id"]
    print(f"✅ Project created: {project_id}")
    return project_id

def test_list_projects(token):
    headers = {"Authorization": f"Bearer {token}"}
    r = requests.get(f"{BASE_URL}/api/projects/", headers=headers)
    assert r.status_code == 200
    projects = r.json()
    print(f"✅ Listed {len(projects)} projects")

if __name__ == "__main__":
    print("🚀 Testing AutoDev AI API...")
    print("=" * 40)
    try:
        test_health()
        token = test_register()
        token = test_login()
        project_id = test_create_project(token)
        test_list_projects(token)
        print("=" * 40)
        print("✅ All tests passed! AutoDev AI is working correctly.")
        print(f"🎯 Test project ID: {project_id}")
        print("🌐 Open http://localhost to use the platform")
    except AssertionError as e:
        print(f"❌ Test failed: {e}")
    except Exception as e:
        print(f"❌ Error: {e}")
        print("Make sure docker compose up is running first!")
