from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
import uuid

class SecurityEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_type: str
    severity: str
    details: Dict[str, Any]
    tenant_id: Optional[str] = None

class AttackAlert(BaseModel):
    alert_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    attack_type: str
    source_ip: Optional[str] = None
    target_entity: str
    payload_sample: str
    tenant_id: Optional[str] = None

class Heartbeat(BaseModel):
    status: str
    active_connections: int

