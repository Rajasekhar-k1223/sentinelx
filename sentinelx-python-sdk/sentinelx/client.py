import httpx
import json
import logging
from typing import Optional
from .models import ProjectCredentials, HealthStatus, SecurityEvent, AttackAlert, AuthToken

logger = logging.getLogger(__name__)

class SentinelXClient:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.client = httpx.AsyncClient(base_url=self.base_url)
        self.token: Optional[str] = None
        self.project_id: Optional[str] = None

    async def register_project(self, credentials: ProjectCredentials) -> bool:
        """Register and authenticate the project with SentinelX mesh."""
        self.project_id = credentials.project_id
        response = await self.client.post(
            "/api/v1/projects/register",
            json=credentials.model_dump()
        )
        if response.status_code == 200:
            auth_data = response.json()
            self.token = auth_data.get("token")
            self.client.headers.update({"Authorization": f"Bearer {self.token}"})
            logger.info(f"Project {self.project_id} successfully authenticated with SentinelX.")
            return True
        else:
            logger.error(f"Failed to authenticate: {response.text}")
            return False

    async def send_heartbeat(self, status: HealthStatus) -> bool:
        """Send a heartbeat to the mesh core to maintain active status."""
        response = await self.client.post(
            "/api/v1/projects/heartbeat",
            json=status.model_dump(mode='json')
        )
        return response.status_code == 200

    async def send_security_event(self, event: SecurityEvent) -> bool:
        """Send a standard security event."""
        response = await self.client.post(
            "/api/v1/events/security",
            json=event.model_dump(mode='json')
        )
        return response.status_code == 200

    async def send_attack_alert(self, alert: AttackAlert) -> bool:
        """Send a high-priority attack alert."""
        response = await self.client.post(
            "/api/v1/events/attack",
            json=alert.model_dump(mode='json')
        )
        return response.status_code == 200

    async def close(self):
        await self.client.aclose()
