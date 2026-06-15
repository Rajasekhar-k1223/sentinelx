import redis.asyncio as redis
import json
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

class EventBus:
    def __init__(self, redis_url: str = "redis://localhost:6379"):
        self.redis_url = redis_url
        self.client = None

    async def connect(self):
        self.client = redis.from_url(self.redis_url)
        logger.info(f"Connected to Redis Event Bus at {self.redis_url}")

    async def publish(self, stream_name: str, event_data: Dict[str, Any]):
        if not self.client:
            await self.connect()
        try:
            # Using XADD to append event to stream
            await self.client.xadd(stream_name, {"payload": json.dumps(event_data)})
            logger.debug(f"Published event to stream {stream_name}")
        except Exception as e:
            logger.error(f"Failed to publish to stream {stream_name}: {e}")

event_bus = EventBus()
