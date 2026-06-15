import asyncio
from sentinelx.client import SentinelXClient
from sentinelx.models import ProjectCredentials, AttackAlert, HealthStatus

async def main():
    print("Testing SentinelX Mesh Integration...")
    
    # Initialize client
    client = SentinelXClient(base_url="http://localhost:8000")
    
    # Register Project
    creds = ProjectCredentials(project_id="monitorix-node-01", api_key="secret_key_123")
    print(f"Registering project: {creds.project_id}")
    auth_success = await client.register_project(creds)
    
    if auth_success:
        print("Registration successful!")
        
        # Send Heartbeat
        print("Sending heartbeat...")
        health = HealthStatus(
            project_id=creds.project_id,
            status="healthy",
            active_connections=15,
            metrics={"cpu_usage": 45, "ram_usage": 1024}
        )
        await client.send_heartbeat(health)
        print("Heartbeat sent.")
        
        # Send Attack Alert
        print("Sending attack alert...")
        alert = AttackAlert(
            project_id=creds.project_id,
            attack_type="sql_injection",
            source_ip="192.168.1.100",
            target_entity="api_gateway",
            payload_sample="SELECT * FROM users WHERE id = '1' OR 1=1;",
            confidence_score=0.95
        )
        await client.send_attack_alert(alert)
        print("Attack alert sent.")
    else:
        print("Registration failed.")
        
    await client.close()

if __name__ == "__main__":
    asyncio.run(main())
