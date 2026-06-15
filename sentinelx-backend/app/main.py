from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from typing import List, Dict
import hmac
import hashlib
import time
import logging
from sqlalchemy import select
from app.api.routers import router
from app.db import init_db, close_db, AsyncSessionLocal, Project

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="SentinelX Federated Security Brain")

# WebSocket Connection Manager for C2
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, project_id: str):
        await websocket.accept()
        self.active_connections[project_id] = websocket
        logger.info(f"WebSocket connected: {project_id}")

    def disconnect(self, project_id: str):
        if project_id in self.active_connections:
            del self.active_connections[project_id]
            logger.info(f"WebSocket disconnected: {project_id}")

    async def broadcast_command(self, command: str, payload: dict):
        for pid, connection in self.active_connections.items():
            try:
                await connection.send_json({"command": command, "payload": payload})
                logger.info(f"Sent {command} to {pid}")
            except Exception as e:
                logger.error(f"Error sending to {pid}: {e}")

    async def send_command_to_node(self, project_id: str, payload: dict) -> bool:
        if project_id in self.active_connections:
            try:
                await self.active_connections[project_id].send_json(payload)
                logger.info(f"Sent command to specific node: {project_id}")
                return True
            except Exception as e:
                logger.error(f"Error sending to node {project_id}: {e}")
        return False

manager = ConnectionManager()

class EventConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_event(self, event_data: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(event_data)
            except Exception:
                pass

event_manager = EventConnectionManager()
app.state.event_manager = event_manager

@app.websocket("/ws/events")
async def ws_events_endpoint(websocket: WebSocket):
    await event_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        event_manager.disconnect(websocket)


@app.websocket("/ws/commands/{project_id}")
async def websocket_endpoint(websocket: WebSocket, project_id: str):
    await manager.connect(websocket, project_id)
    try:
        while True:
            data = await websocket.receive_text()
            # In a full implementation, nodes could ack commands here
    except WebSocketDisconnect:
        manager.disconnect(project_id)

@app.middleware("http")
async def verify_hmac_signature(request: Request, call_next):
    if not request.url.path.startswith("/api/") or request.url.path.endswith("/register"):
        return await call_next(request)

    project_id = request.headers.get("X-Project-ID")
    signature = request.headers.get("X-Signature")
    timestamp = request.headers.get("X-Timestamp")

    if not all([project_id, signature, timestamp]):
        return JSONResponse(status_code=401, content={"detail": "Missing authentication headers"})

    current_time = int(time.time())
    try:
        req_time = int(timestamp)
        if abs(current_time - req_time) > 300:
            return JSONResponse(status_code=401, content={"detail": "Request timestamp expired (Replay prevention)"})
    except ValueError:
        return JSONResponse(status_code=400, content={"detail": "Invalid timestamp format"})

    secret_key = None
    async with AsyncSessionLocal() as session:
        # First try direct project lookup
        result = await session.execute(select(Project).where(Project.project_id == project_id))
        project = result.scalar_one_or_none()
        if project:
            secret_key = project.api_key_hash
        else:
            # If not found directly, check for tenant prefix (e.g. elsea_monitorix_node)
            if "_" in project_id:
                parts = project_id.split("_", 1)
                tenant_id = parts[0]
                real_project_id = parts[1]
                
                from app.db import TenantProjectKey
                tk_res = await session.execute(select(TenantProjectKey).where(
                    TenantProjectKey.tenant_id == tenant_id,
                    TenantProjectKey.project_id == real_project_id
                ))
                tk = tk_res.scalar_one_or_none()
                if tk and tk.sdk_api_key:
                    secret_key = tk.sdk_api_key

    if not secret_key:
        return JSONResponse(status_code=401, content={"detail": "Invalid Project ID"})

    body = await request.body()
    
    message = f"{timestamp}:{request.method}:{request.url.path}:{body.decode('utf-8')}"
    expected_sig = hmac.new(
        secret_key.encode('utf-8'), 
        message.encode('utf-8'), 
        hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, signature):
        logger.warning(f"Signature mismatch for {project_id}")
        return JSONResponse(status_code=401, content={"detail": "Invalid Signature"})

    async def receive():
        return {"type": "http.request", "body": body}
    request._receive = receive

    response = await call_next(request)
    return response

app.include_router(router, prefix="/api")

from app.engine import run_correlation_engine
import asyncio

@app.on_event("startup")
async def on_startup():
    logger.info("SentinelX Backend Initializing databases (MySQL, MongoDB, Redis)...")
    await init_db()
    asyncio.create_task(run_correlation_engine())

@app.on_event("shutdown")
async def on_shutdown():
    logger.info("SentinelX Backend shutting down databases...")
    await close_db()
