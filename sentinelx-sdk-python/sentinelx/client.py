import httpx
import hmac
import hashlib
import time
import json
import logging
import asyncio
import websockets
from typing import Optional, Callable
from .models import SecurityEvent, AttackAlert, Heartbeat

logger = logging.getLogger(__name__)

class SentinelXClient:
    def __init__(self, base_url: str, project_id: str, api_key: str):
        self.base_url = base_url.rstrip("/")
        self.project_id = project_id
        self.api_key = api_key
        self.client = httpx.AsyncClient(base_url=self.base_url)

    def _generate_hmac_headers(self, method: str, path: str, payload_str: str) -> dict:
        timestamp = str(int(time.time()))
        message = f"{timestamp}:{method}:{path}:{payload_str}"
        signature = hmac.new(
            self.api_key.encode('utf-8'),
            message.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()

        return {
            "X-Project-ID": self.project_id,
            "X-Timestamp": timestamp,
            "X-Signature": signature,
            "Content-Type": "application/json"
        }

    async def _signed_request(self, method: str, path: str, payload: dict) -> httpx.Response:
        payload_str = json.dumps(payload)
        headers = self._generate_hmac_headers(method, path, payload_str)
        res = await self.client.request(
            method, 
            path, 
            content=payload_str, 
            headers=headers
        )
        
        # Self-healing rotation: If 401 Unauthorized, re-fetch key from DB and retry
        if res.status_code == 401 and path != "/api/register":
            logger.warning(f"Signature unauthorized (401) for {self.project_id}. Attempting key rotation recovery...")
            if await self.register_project():
                # Re-generate signature with the new key and retry
                new_headers = self._generate_hmac_headers(method, path, payload_str)
                logger.info(f"Retrying request to {path} with rotated key...")
                res = await self.client.request(
                    method,
                    path,
                    content=payload_str,
                    headers=new_headers
                )
        return res

    async def register_project(self) -> bool:
        res = await self._signed_request("POST", "/api/register", {})
        if res.status_code == 200:
            try:
                data = res.json()
                if "api_key" in data:
                    self.api_key = data["api_key"]
                    logger.info(f"Dynamically retrieved API key for {self.project_id}")
            except Exception as e:
                logger.error(f"Error parsing registration response: {e}")
            return True
        return False

    async def authenticate(self) -> bool:
        res = await self._signed_request("POST", "/api/authenticate", {})
        return res.status_code == 200

    async def send_heartbeat(self, data: Heartbeat) -> bool:
        res = await self._signed_request("POST", "/api/heartbeat", data.model_dump())
        return res.status_code == 200

    async def send_security_event(self, event: SecurityEvent) -> bool:
        res = await self._signed_request("POST", "/api/events/security", event.model_dump())
        return res.status_code == 200

    async def send_attack_alert(self, alert: AttackAlert) -> bool:
        res = await self._signed_request("POST", "/api/events/attack", alert.model_dump())
        return res.status_code == 200

    async def get_config(self) -> dict:
        res = await self._signed_request("GET", "/api/config", {})
        if res.status_code == 200:
            return res.json()
        return {}

    # Command Handling Methods
    def receive_commands(self, callback: Callable):
        # In a full implementation, this connects to the websocket or long-polls
        logger.info("Command receiver hook registered.")

    async def acknowledge_command(self, command_id: str) -> bool:
        res = await self._signed_request("POST", f"/api/commands/ack/{command_id}", {})
        return res.status_code == 200

    async def connect_websocket(self, command_handler: Callable):
        ws_url = self.base_url.replace("http://", "ws://").replace("https://", "wss://") + f"/ws/commands/{self.project_id}"
        logger.info(f"Connecting to Command WebSocket at {ws_url}")
        
        while True:
            try:
                async with websockets.connect(ws_url) as websocket:
                    logger.info("Command WebSocket connected successfully.")
                    while True:
                        message = await websocket.recv()
                        data = json.loads(message)
                        logger.warning(f"Received C2 Command: {data['command']}")
                        await command_handler(data['command'], data['payload'])
            except websockets.exceptions.ConnectionClosed:
                logger.warning("Command WebSocket disconnected. Retrying in 5 seconds...")
                await asyncio.sleep(5)
            except Exception as e:
                logger.error(f"WebSocket connection error: {e}. Retrying in 5 seconds...")
                await asyncio.sleep(5)

    # State Methods
    async def enter_isolation_mode(self):
        logger.warning(f"[{self.project_id}] Entering strict Isolation Mode.")

    async def enable_local_fail_safe(self):
        logger.warning(f"[{self.project_id}] Enabling Local Fail-Safe Mode (disconnected).")

    async def reconnect_and_sync(self):
        logger.info(f"[{self.project_id}] Reconnecting and syncing Threat Intel...")

    async def close(self):
        await self.client.aclose()
