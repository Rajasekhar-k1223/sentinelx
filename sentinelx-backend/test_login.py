import httpx
import hmac
import hashlib
import time
import json

def test_flow():
    backend_url = "http://localhost:8000"
    project_id = "dashboard_node"
    
    print("1. Registering project to get API key...")
    r = httpx.post(f"{backend_url}/api/register", headers={"X-Project-ID": project_id})
    print("Register Response:", r.status_code, r.json())
    api_key = r.json().get("api_key")
    if not api_key:
        print("Failed to retrieve API key!")
        return
        
    print("\n2. Simulating login request...")
    login_payload = {"username": "superadmin", "password": "superadmin"}
    payload_str = json.dumps(login_payload, separators=(',', ':'))
    
    timestamp = str(int(time.time()))
    path = "/api/auth/login"
    message = f"{timestamp}:POST:{path}:{payload_str}"
    
    signature = hmac.new(
        api_key.encode('utf-8'),
        message.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()
    
    headers = {
        "X-Project-ID": project_id,
        "X-Timestamp": timestamp,
        "X-Signature": signature,
        "Content-Type": "application/json"
    }
    
    r = httpx.post(f"{backend_url}{path}", headers=headers, json=login_payload)
    print("Login Response status:", r.status_code)
    try:
        print("Login Response json:", r.json())
    except Exception:
        print("Login Response text:", r.text)

if __name__ == "__main__":
    test_flow()
