import asyncio
import logging
from datetime import datetime, timedelta
from app.db import get_mongo_db
from app.main import manager

logger = logging.getLogger(__name__)

async def run_correlation_engine():
    logger.info("SentinelX Correlation Engine Started.")
    
    while True:
        try:
            mongo_db = get_mongo_db()
            if mongo_db is not None:
                # Look for new alerts in the last minute
                one_minute_ago = datetime.utcnow() - timedelta(minutes=1)
                
                # MongoDB query for timestamp >= one_minute_ago
                query = {"timestamp": {"$gte": one_minute_ago}}
                cursor = mongo_db.attack_alerts.find(query)
                recent_alerts = await cursor.to_list(length=100)
                
                if len(recent_alerts) > 0:
                    logger.warning(f"CORRELATION: Detected {len(recent_alerts)} critical alerts in the last minute!")
                    
                    # If we see an SQL Injection or Remote Code Execution, we immediately issue a block command
                    for alert in recent_alerts:
                        attack_type = alert.get("attack_type")
                        if attack_type in ["sql_injection", "remote_code_execution", "vulnerability_scan_completed"]:
                            logger.error(f"CORRELATION THRESHOLD MET: {attack_type} detected.")
                            logger.error("BROADCASTING GLOBAL ISOLATION COMMAND TO ALL SHIELDS!")
                            
                            await manager.broadcast_command("GLOBAL_ISOLATION", {
                                "reason": f"Correlated {attack_type} attack from {alert.get('source_ip')}",
                                "target": alert.get("target_entity"),
                                "action": "BLOCK_IP_AND_ISOLATE_NODE"
                            })
                            # We break so we don't spam the broadcast if there are multiple
                            break
                            
        except Exception as e:
            logger.error(f"Correlation Engine Error: {e}")
            
        await asyncio.sleep(10) # Run analysis every 10 seconds
