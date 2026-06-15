import asyncio
import json
import logging
from app.services.event_bus import event_bus

logger = logging.getLogger(__name__)

class IncidentCorrelationEngine:
    def __init__(self, stream_name: str = "stream:events:attack"):
        self.stream_name = stream_name
        self.is_running = False

    async def start(self):
        self.is_running = True
        logger.info("Incident Correlation Engine started. Listening for attacks...")
        if not event_bus.client:
            await event_bus.connect()
        
        last_id = "0"
        while self.is_running:
            try:
                # Block for up to 1 second waiting for new events
                response = await event_bus.client.xread(
                    {self.stream_name: last_id}, 
                    count=10, 
                    block=1000
                )
                
                if response:
                    for stream, messages in response:
                        for message_id, data in messages:
                            last_id = message_id
                            payload = json.loads(data[b"payload"].decode("utf-8"))
                            await self.correlate(payload)
            except Exception as e:
                logger.error(f"Error in Incident Engine loop: {e}")
                await asyncio.sleep(2)

    async def correlate(self, alert_data: dict):
        # A real engine would check DB for recent events with same target/source
        project = alert_data.get("project_id", "Unknown")
        target = alert_data.get("target_entity", "Unknown")
        attack = alert_data.get("attack_type", "Unknown")
        
        logger.warning(
            f"⚠️ CORRELATION TRIGGERED: Alert from {project} "
            f"indicating {attack} against {target}. Creating Incident Ticket..."
        )
        
        # Here we would insert into the PostgreSQL Incidents table
        # and potentially broadcast isolation commands

    def stop(self):
        self.is_running = False
        logger.info("Incident Correlation Engine stopped.")

incident_engine = IncidentCorrelationEngine()
