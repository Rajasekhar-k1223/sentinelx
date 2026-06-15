from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel
from typing import Dict, Any, Optional
from app.services.event_bus import event_bus

router = APIRouter()

class SecurityEvent(BaseModel):
    event_id: str
    project_id: str
    event_type: str
    severity: str
    timestamp: str
    details: Dict[str, Any]

class AttackAlert(BaseModel):
    alert_id: str
    project_id: str
    attack_type: str
    source_ip: Optional[str] = None
    target_entity: str
    timestamp: str
    payload_sample: str
    confidence_score: float

@router.post("/security")
async def receive_security_event(event: SecurityEvent, background_tasks: BackgroundTasks):
    background_tasks.add_task(event_bus.publish, "stream:events:security", event.model_dump())
    return {"status": "received"}

@router.post("/attack")
async def receive_attack_alert(alert: AttackAlert, background_tasks: BackgroundTasks):
    # High priority stream
    background_tasks.add_task(event_bus.publish, "stream:events:attack", alert.model_dump())
    
    # In a real system, this might immediately trigger the isolation-engine
    return {"status": "alert_processed"}
