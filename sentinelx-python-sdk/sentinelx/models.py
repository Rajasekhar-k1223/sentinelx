from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
from datetime import datetime
import uuid

class ProjectCredentials(BaseModel):
    project_id: str
    api_key: str

class AuthToken(BaseModel):
    token: str
    expires_at: int

class HealthStatus(BaseModel):
    project_id: str
    status: str = Field(description="e.g., 'healthy', 'degraded', 'isolated'")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    active_connections: int
    metrics: Dict[str, Any] = Field(default_factory=dict)

class SecurityEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    event_type: str = Field(description="e.g., 'login_failed', 'firewall_block'")
    severity: str = Field(description="'low', 'medium', 'high', 'critical'")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    details: Dict[str, Any]

class AttackAlert(BaseModel):
    alert_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    attack_type: str = Field(description="e.g., 'ddos', 'sql_injection', 'malware'")
    source_ip: Optional[str] = None
    target_entity: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    payload_sample: str = ""
    confidence_score: float = Field(ge=0.0, le=1.0)
