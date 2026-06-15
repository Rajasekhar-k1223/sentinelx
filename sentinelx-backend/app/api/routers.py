from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from typing import Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import json
import logging
import base64
import hmac
import hashlib
import time
import secrets
from datetime import datetime
from app.db import get_db, get_mongo_db

logger = logging.getLogger(__name__)
router = APIRouter()

JWT_SECRET = "sentinelx_secret_jwt_key_90210_token"

def generate_token(username: str, role: str, project_id: Optional[str], user_id: Optional[int] = None) -> str:
    payload = {
        "username": username,
        "role": role,
        "project_id": project_id,
        "user_id": user_id,
        "exp": int(time.time()) + 86400 * 7 # 7 days
    }
    payload_b64 = base64.b64encode(json.dumps(payload).encode('utf-8')).decode('utf-8')
    sig = hmac.new(JWT_SECRET.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).hexdigest()
    return f"{payload_b64}.{sig}"
    
def verify_token(token: str) -> Optional[dict]:
    try:
        parts = token.split('.')
        if len(parts) != 2:
            return None
        payload_b64, sig = parts
        expected_sig = hmac.new(JWT_SECRET.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected_sig, sig):
            return None
        payload = json.loads(base64.b64decode(payload_b64.encode('utf-8')).decode('utf-8'))
        if payload.get("exp", 0) < time.time():
            return None
        return payload
    except Exception:
        return None

def get_user_tenant_limit(request: Request) -> Optional[str]:
    token = None
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
    else:
        token = request.cookies.get("sentinelx_auth_token")
        
    if token:
        payload = verify_token(token)
        if payload:
            uid = payload.get("user_id")
            return str(uid) if uid is not None else None
    return None

class SignupRequest(BaseModel):
    username: str
    password: str
    role: Optional[str] = "admin"
    project_id: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: str


class SecurityEvent(BaseModel):
    event_id: str
    event_type: str
    severity: str
    details: Dict[str, Any]
    tenant_id: Optional[str] = None

class AttackAlert(BaseModel):
    alert_id: str
    attack_type: str
    source_ip: Optional[str] = None
    target_entity: str
    payload_sample: str
    tenant_id: Optional[str] = None


class Heartbeat(BaseModel):
    status: str
    active_connections: int

def get_project_id(request: Request) -> str:
    return request.headers.get("X-Project-ID", "unknown")

import secrets

@router.post("/register")
async def register_project(request: Request):
    pid = get_project_id(request)
    if pid == "unknown":
        return {"status": "error", "message": "Missing X-Project-ID header"}
        
    from app.db import AsyncSessionLocal, Project, TenantProjectKey
    from sqlalchemy import select
    
    async with AsyncSessionLocal() as session:
        # 1. Direct Project check
        result = await session.execute(select(Project).where(Project.project_id == pid))
        project = result.scalar_one_or_none()
        if project:
            logger.info(f"Retrieved credentials for existing project: {pid}")
            return {
                "status": "ok",
                "message": "Project registered",
                "api_key": project.api_key_hash
            }
            
        # 2. Tenant prefix check (e.g. 2_monitorix_node)
        if "_" in pid:
            parts = pid.split("_", 1)
            tenant_id = parts[0]
            real_project_id = parts[1]
            
            # Look up tenant-specific key
            tk_res = await session.execute(select(TenantProjectKey).where(
                TenantProjectKey.tenant_id == tenant_id,
                TenantProjectKey.project_id == real_project_id
            ))
            tk = tk_res.scalar_one_or_none()
            if tk and tk.sdk_api_key:
                logger.info(f"Retrieved credentials for tenant project: {pid}")
                return {
                    "status": "ok",
                    "message": "Project registered",
                    "api_key": tk.sdk_api_key
                }
                
        # 3. Default register behavior
        new_key = f"key_{secrets.token_hex(16)}"
        project = Project(
            project_id=pid,
            api_key_hash=new_key,
            is_active=True
        )
        session.add(project)
        await session.commit()
        logger.info(f"Registered new physical project: {pid}")
        return {
            "status": "ok",
            "message": "Project registered",
            "api_key": new_key
        }


@router.post("/authenticate")
async def authenticate():
    return {"status": "ok", "message": "Authenticated"}

@router.post("/auth/signup")
async def signup(data: SignupRequest):
    from app.db import AsyncSessionLocal, User
    from sqlalchemy import select
    import hashlib
    
    async with AsyncSessionLocal() as session:
        # Check if user already exists
        result = await session.execute(select(User).where(User.username == data.username))
        if result.scalar_one_or_none():
            return {"status": "error", "message": "Username already exists"}
            
        # If no users exist, make the first one a superadmin
        count_res = await session.execute(select(func.count(User.id)))
        user_count = count_res.scalar()
        
        final_role = data.role
        final_project_id = data.project_id
        if user_count == 0:
            final_role = "superadmin"
            final_project_id = None
            
        # Hash password
        salt = "sentinelx_salt_"
        pwd_hash = hashlib.sha256((salt + data.password).encode('utf-8')).hexdigest()
        
        user = User(
            username=data.username,
            password_hash=pwd_hash,
            role=final_role,
            project_id=final_project_id
        )
        session.add(user)
        await session.commit()
        return {"status": "ok", "message": "User registered successfully", "role": final_role}

@router.post("/auth/login")
async def login(data: LoginRequest):
    from app.db import AsyncSessionLocal, User
    from sqlalchemy import select
    import hashlib
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.username == data.username))
        user = result.scalar_one_or_none()
        if not user:
            return {"status": "error", "message": "Invalid credentials"}
            
        salt = "sentinelx_salt_"
        pwd_hash = hashlib.sha256((salt + data.password).encode('utf-8')).hexdigest()
        if pwd_hash != user.password_hash:
            return {"status": "error", "message": "Invalid credentials"}
            
        token = generate_token(user.username, user.role, user.project_id, user_id=user.id)
        return {
            "status": "ok",
            "token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "role": user.role,
                "project_id": user.project_id
            }
        }

@router.get("/auth/me")
async def get_me(request: Request):
    token = None
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
    else:
        token = request.cookies.get("sentinelx_auth_token")
        
    if not token:
        return {"status": "error", "message": "Not authenticated"}
        
    payload = verify_token(token)
    if not payload:
        return {"status": "error", "message": "Invalid token or expired"}
        
    return {
        "status": "ok",
        "user": {
            "username": payload["username"],
            "role": payload["role"],
            "project_id": payload["project_id"]
        }
    }


@router.post("/heartbeat")
async def receive_heartbeat(data: Heartbeat, request: Request):
    logger.info(f"Received heartbeat from {get_project_id(request)}: {data.status}")
    return {"status": "acknowledged"}

@router.post("/events/security")
async def receive_security_event(event: SecurityEvent, request: Request):
    pid = get_project_id(request)
    logger.info(f"Ingested security event from {pid}: {event.event_type}")
    
    db_project_id = pid
    if event.tenant_id and not pid.startswith(f"{event.tenant_id}_"):
        db_project_id = f"{event.tenant_id}_{pid}"
        
    mongo_db = get_mongo_db()
    
    now = datetime.utcnow()
    if mongo_db is not None:
        await mongo_db.security_events.insert_one({
            "event_id": event.event_id,
            "project_id": db_project_id,
            "event_type": event.event_type,
            "severity": event.severity,
            "details": event.details,
            "timestamp": now
        })
        
    if hasattr(request.app.state, "event_manager"):
        await request.app.state.event_manager.broadcast_event({
            "type": "security_event",
            "event_id": event.event_id,
            "project_id": db_project_id,
            "event_type": event.event_type,
            "severity": event.severity,
            "details": event.details,
            "timestamp": now.isoformat()
        })
    
    return {"status": "ingested"}

@router.post("/events/attack")
async def receive_attack_alert(alert: AttackAlert, request: Request):
    pid = get_project_id(request)
    logger.error(f"ATTACK ALERT from {pid}: {alert.attack_type} against {alert.target_entity}")
    
    db_project_id = pid
    if alert.tenant_id and not pid.startswith(f"{alert.tenant_id}_"):
        db_project_id = f"{alert.tenant_id}_{pid}"
        
    mongo_db = get_mongo_db()
    
    now = datetime.utcnow()
    if mongo_db is not None:
        await mongo_db.attack_alerts.insert_one({
            "alert_id": alert.alert_id,
            "project_id": db_project_id,
            "attack_type": alert.attack_type,
            "source_ip": alert.source_ip,
            "target_entity": alert.target_entity,
            "payload_sample": alert.payload_sample,
            "timestamp": now
        })
        
    if hasattr(request.app.state, "event_manager"):
        await request.app.state.event_manager.broadcast_event({
            "type": "attack_alert",
            "alert_id": alert.alert_id,
            "project_id": db_project_id,
            "attack_type": alert.attack_type,
            "source_ip": alert.source_ip,
            "target_entity": alert.target_entity,
            "payload_sample": alert.payload_sample,
            "timestamp": now.isoformat()
        })
    
    return {"status": "alert_processed"}


@router.post("/commands/broadcast")
async def broadcast_command(command: Dict[str, Any]):
    return {"status": "broadcasting", "command": command}

@router.post("/isolation/enable")
async def enable_isolation():
    logger.warning("ISOLATION MODE REQUESTED FOR MESH")
    return {"status": "isolating"}

@router.post("/threat-intel/sync")
async def sync_threat_intel():
    return {"status": "synced", "iocs": []}

@router.get("/events/security")
async def get_security_events(request: Request, limit: int = 50):
    mongo_db = get_mongo_db()
    events = []
    if mongo_db is not None:
        query = {}
        tenant_id = get_user_tenant_limit(request)
        if tenant_id:
            query["project_id"] = {"$regex": f"^{tenant_id}_"}
        cursor = mongo_db.security_events.find(query).sort("timestamp", -1).limit(limit)
        async for document in cursor:
            document['_id'] = str(document['_id'])
            if 'timestamp' in document and document['timestamp']:
                document['timestamp'] = document['timestamp'].isoformat()
            events.append(document)
            
    return {"status": "ok", "events": events}

@router.get("/events/attack")
async def get_attack_alerts(request: Request, limit: int = 50):
    mongo_db = get_mongo_db()
    alerts = []
    if mongo_db is not None:
        query = {}
        tenant_id = get_user_tenant_limit(request)
        if tenant_id:
            query["project_id"] = {"$regex": f"^{tenant_id}_"}
        cursor = mongo_db.attack_alerts.find(query).sort("timestamp", -1).limit(limit)
        async for document in cursor:
            document['_id'] = str(document['_id'])
            if 'timestamp' in document and document['timestamp']:
                document['timestamp'] = document['timestamp'].isoformat()
            alerts.append(document)
            
    return {"status": "ok", "alerts": alerts}

@router.get("/dashboard/overview")
async def dashboard_overview(request: Request):
    mongo_db = get_mongo_db()
    incidents = 0
    tenant_id = get_user_tenant_limit(request)
    if mongo_db is not None:
        query = {}
        if tenant_id:
            query["project_id"] = {"$regex": f"^{tenant_id}_"}
        incidents = await mongo_db.attack_alerts.count_documents(query)
    
    from app.db import AsyncSessionLocal, Project
    from sqlalchemy import select
    active_nodes = 0
    async with AsyncSessionLocal() as session:
        stmt = select(func.count(Project.id))
        res = await session.execute(stmt)
        active_nodes = res.scalar()
        
    return {"status": "ok", "active_nodes": active_nodes, "active_incidents": incidents}


@router.get("/config")
async def get_node_config(request: Request):
    pid = get_project_id(request)
    
    from app.db import AsyncSessionLocal, Project, TenantProjectKey
    from sqlalchemy import select
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(Project).where(Project.project_id == pid))
        project = result.scalar_one_or_none()
        
        if project:
            # Query all active tenant-specific keys for this node/project
            keys_result = await session.execute(select(TenantProjectKey).where(TenantProjectKey.project_id == pid))
            tenant_keys = keys_result.scalars().all()
            saas_keys = {tk.tenant_id: tk.saas_api_key for tk in tenant_keys if tk.saas_api_key}
            sdk_keys = {tk.tenant_id: tk.sdk_api_key for tk in tenant_keys if tk.sdk_api_key}
            
            return {
                "status": "ok",
                "saas_api_key": project.saas_api_key, # fallback
                "saas_api_keys": saas_keys,
                "sdk_api_keys": sdk_keys
            }
            
    return {"status": "error", "message": "Project not found"}

class ProjectCreate(BaseModel):
    project_id: str
    saas_api_key: Optional[str] = None

@router.get("/projects")
async def list_projects(request: Request):
    from app.db import AsyncSessionLocal, Project, User, TenantProjectKey
    from sqlalchemy import select
    
    tenant_id = get_user_tenant_limit(request)
    async with AsyncSessionLocal() as session:
        stmt = select(Project)
        result = await session.execute(stmt)
        projects = result.scalars().all()
        
        # Load tenant keys if tenant_id exists
        tenant_keys_map = {}
        if tenant_id:
            tk_res = await session.execute(select(TenantProjectKey).where(TenantProjectKey.tenant_id == tenant_id))
            tenant_keys_map = {tk.project_id: tk for tk in tk_res.scalars().all()}
            
        projects_data = []
        need_commit = False
        for p in projects:
            saas_key = ""
            sdk_key = ""
            if tenant_id:
                tk = tenant_keys_map.get(p.project_id)
                if not tk:
                    # Generate a unique SDK key dynamically for this tenant!
                    import secrets
                    new_key = f"key_{secrets.token_hex(16)}"
                    # Fallback to default project saas key if set
                    tk = TenantProjectKey(
                        tenant_id=tenant_id,
                        project_id=p.project_id,
                        sdk_api_key=new_key,
                        saas_api_key=p.saas_api_key if p.saas_api_key else ""
                    )
                    session.add(tk)
                    need_commit = True
                saas_key = tk.saas_api_key or ""
                sdk_key = tk.sdk_api_key or ""
            else:
                saas_key = p.saas_api_key or ""
                sdk_key = p.api_key_hash or ""
                
            projects_data.append({
                "id": p.id,
                "project_id": p.project_id,
                "api_key_hash": sdk_key,
                "saas_api_key": saas_key,
                "is_active": p.is_active,
                "last_heartbeat": p.last_heartbeat.isoformat() if p.last_heartbeat else None,
                "tenant_user": "System"
            })
            
        if need_commit:
            await session.commit()
            
        return {
            "status": "ok",
            "projects": projects_data
        }

@router.post("/projects")
async def add_project(data: ProjectCreate, request: Request):
    from app.db import AsyncSessionLocal, Project, TenantProjectKey
    from sqlalchemy import select
    import secrets
    
    tenant_id = get_user_tenant_limit(request)
    async with AsyncSessionLocal() as session:
        # Check if already exists
        result = await session.execute(select(Project).where(Project.project_id == data.project_id))
        existing = result.scalar_one_or_none()
        if existing:
            if tenant_id:
                # Update tenant-specific key
                tk_res = await session.execute(select(TenantProjectKey).where(
                    TenantProjectKey.tenant_id == tenant_id,
                    TenantProjectKey.project_id == data.project_id
                ))
                tenant_key = tk_res.scalar_one_or_none()
                if not tenant_key:
                    tenant_key = TenantProjectKey(
                        tenant_id=tenant_id,
                        project_id=data.project_id,
                        saas_api_key=data.saas_api_key
                    )
                    session.add(tenant_key)
                else:
                    tenant_key.saas_api_key = data.saas_api_key
            else:
                existing.saas_api_key = data.saas_api_key
            await session.commit()
            return {"status": "ok", "project_id": existing.project_id, "api_key": existing.api_key_hash, "message": "Updated existing project SaaS key"}
            
        new_key = f"key_{secrets.token_hex(16)}"
        project = Project(
            project_id=data.project_id,
            api_key_hash=new_key,
            saas_api_key=data.saas_api_key if not tenant_id else None,
            is_active=True
        )
        session.add(project)
        
        if tenant_id and data.saas_api_key:
            tenant_key = TenantProjectKey(
                tenant_id=tenant_id,
                project_id=data.project_id,
                saas_api_key=data.saas_api_key
            )
            session.add(tenant_key)
            
        await session.commit()
        return {"status": "ok", "project_id": project.project_id, "api_key": new_key}

@router.post("/projects/{project_id}/rotate")
async def rotate_project_key(project_id: str, request: Request):
    from app.db import AsyncSessionLocal, Project, TenantProjectKey
    from sqlalchemy import select
    import secrets
    
    tenant_id = get_user_tenant_limit(request)
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(Project).where(Project.project_id == project_id))
        project = result.scalar_one_or_none()
        if not project:
            return {"status": "error", "message": "Project not found"}
            
        new_key = f"key_{secrets.token_hex(16)}"
        if tenant_id:
            tk_res = await session.execute(select(TenantProjectKey).where(
                TenantProjectKey.tenant_id == tenant_id,
                TenantProjectKey.project_id == project_id
            ))
            tenant_key = tk_res.scalar_one_or_none()
            if not tenant_key:
                tenant_key = TenantProjectKey(
                    tenant_id=tenant_id,
                    project_id=project_id,
                    sdk_api_key=new_key
                )
                session.add(tenant_key)
            else:
                tenant_key.sdk_api_key = new_key
        else:
            project.api_key_hash = new_key
            
        await session.commit()
        return {"status": "ok", "project_id": project_id, "api_key": new_key}


class ProjectUpdate(BaseModel):
    saas_api_key: str

@router.post("/projects/{project_id}/saas-key")
async def update_saas_key(project_id: str, data: ProjectUpdate, request: Request):
    from app.db import AsyncSessionLocal, Project, TenantProjectKey, get_mongo_db
    from sqlalchemy import select
    
    tenant_id = get_user_tenant_limit(request)
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(Project).where(Project.project_id == project_id))
        project = result.scalar_one_or_none()
        if not project:
            return {"status": "error", "message": "Project not found"}
            
        if tenant_id:
            # Save tenant-specific key
            tk_res = await session.execute(select(TenantProjectKey).where(
                TenantProjectKey.tenant_id == tenant_id,
                TenantProjectKey.project_id == project_id
            ))
            tenant_key = tk_res.scalar_one_or_none()
            if not tenant_key:
                tenant_key = TenantProjectKey(
                    tenant_id=tenant_id,
                    project_id=project_id,
                    saas_api_key=data.saas_api_key
                )
                session.add(tenant_key)
            else:
                tenant_key.saas_api_key = data.saas_api_key
        else:
            project.saas_api_key = data.saas_api_key
            
        await session.commit()
        
        # Purge old MongoDB events to flush out old tenant agents telemetry
        mongo_db = get_mongo_db()
        if mongo_db is not None:
            db_project_id = f"{tenant_id}_{project_id}" if tenant_id else project_id
            await mongo_db.security_events.delete_many({"project_id": db_project_id})
            await mongo_db.attack_alerts.delete_many({"project_id": db_project_id})
            logger.info(f"Purged MongoDB telemetry logs for tenant: {db_project_id}")
            
        return {"status": "ok", "message": "SaaS API Key updated successfully and database telemetry purged"}



@router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    from app.db import AsyncSessionLocal, Project
    from sqlalchemy import select
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(Project).where(Project.project_id == project_id))
        project = result.scalar_one_or_none()
        if not project:
            return {"status": "error", "message": "Project not found"}
            
        await session.delete(project)
        await session.commit()
        return {"status": "ok", "message": "Project deleted successfully"}

class CommandExecute(BaseModel):
    project_id: str
    command: str

class CommandResponse(BaseModel):
    cmd_id: str
    output: str

command_responses: Dict[str, str] = {}

@router.post("/commands/execute")
async def execute_command(data: CommandExecute):
    from app.main import manager
    import secrets
    import asyncio
    
    cmd_id = f"cmd_{secrets.token_hex(8)}"
    payload = {
        "command": "execute",
        "payload": {
            "cmd_id": cmd_id,
            "cmd": data.command
        }
    }
    
    # Send the command to the WebSocket
    sent = await manager.send_command_to_node(data.project_id, payload)
    if not sent:
        return {"status": "error", "message": f"Agent {data.project_id} is not connected via WebSocket C2."}
        
    # Poll for response up to 5 seconds
    timeout = 5.0
    elapsed = 0.0
    while elapsed < timeout:
        if cmd_id in command_responses:
            output = command_responses.pop(cmd_id)
            return {"status": "ok", "output": output}
        await asyncio.sleep(0.1)
        elapsed += 0.1
        
    return {"status": "error", "message": "Command execution timed out (Agent took too long to respond)."}

@router.post("/commands/response")
async def receive_command_response(data: CommandResponse):
    command_responses[data.cmd_id] = data.output
    return {"status": "acknowledged"}

