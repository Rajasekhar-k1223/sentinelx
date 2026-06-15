import asyncio
import logging
import nmap
import sys
from sentinelx.client import SentinelXClient
from sentinelx.models import Heartbeat, SecurityEvent

import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def run_redrainbow_connector():
    logger.info("Starting RedRainbow Offensive Scanner...")

    client = SentinelXClient(
        base_url=os.environ.get("SENTINELX_URL", "http://localhost:8000"),
        project_id=os.environ.get("SENTINELX_PROJECT_ID", "redrainbow_node"),
        api_key=os.environ.get("SENTINELX_API_KEY", "")
    )

    connected = False
    while not connected:
        try:
            if await client.register_project() and await client.authenticate():
                logger.info("Successfully connected RedRainbow to SentinelX Mesh.")
                connected = True
            else:
                logger.error("Failed to connect RedRainbow to SentinelX. Retrying in 5 seconds...")
                await asyncio.sleep(5)
        except Exception as e:
            logger.error(f"Error connecting RedRainbow to SentinelX: {e}. Retrying in 5 seconds...")
            await asyncio.sleep(5)

    active_tenant_tasks = {} # tenant_id -> { "task": task, "sdk_key": sdk_key }

    async def run_tenant_loop(tenant_id, sdk_key):
        logger.info(f"Starting worker for tenant {tenant_id}...")
        tenant_client = SentinelXClient(
            base_url=client.base_url,
            project_id=f"{tenant_id}_{client.project_id}",
            api_key=sdk_key
        )

        try:
            await tenant_client.register_project()
            await tenant_client.authenticate()
            logger.info(f"Tenant {tenant_id} authenticated with SentinelX.")
        except Exception as ex:
            logger.error(f"Tenant {tenant_id} authentication failed: {ex}")
            return

        async def heartbeat_loop():
            while True:
                hb = Heartbeat(status="healthy", active_connections=5)
                await tenant_client.send_heartbeat(hb)
                await asyncio.sleep(30)

        async def run_nmap_scan():
            logger.info(f"Initializing Nmap Port Scanner for tenant {tenant_id} target 127.0.0.1...")
            try:
                nm = nmap.PortScanner()
            except nmap.PortScannerError:
                logger.error("Nmap not found. Please install Nmap on your system.")
                return
            except Exception as e:
                logger.error(f"Unexpected error initializing Nmap: {e}")
                return

            while True:
                logger.info(f"Starting scheduled offensive port scan for tenant {tenant_id}...")
                try:
                    loop = asyncio.get_running_loop()
                    scan_data = await loop.run_in_executor(None, lambda: nm.scan('127.0.0.1', '21-8000'))
                    
                    open_ports = []
                    if '127.0.0.1' in nm.all_hosts():
                        for proto in nm['127.0.0.1'].all_protocols():
                            lport = nm['127.0.0.1'][proto].keys()
                            for port in lport:
                                state = nm['127.0.0.1'][proto][port]['state']
                                if state == 'open':
                                    name = nm['127.0.0.1'][proto][port]['name']
                                    open_ports.append({"port": port, "service": name})
                                    logger.warning(f"RedRainbow discovered open port: {port}/tcp ({name}) for tenant {tenant_id}")

                    if open_ports:
                        event = SecurityEvent(
                            event_type="vulnerability_scan_completed",
                            severity="medium",
                            details={
                                "vulnerabilities_found": len(open_ports),
                                "target_subnet": "127.0.0.1",
                                "open_ports": open_ports
                            },
                            tenant_id=tenant_id
                        )
                        await tenant_client.send_security_event(event)
                        logger.info(f"Transmitted scan results for tenant {tenant_id} to SentinelX Brain.")
                    else:
                        logger.info(f"Scan complete for tenant {tenant_id}. No open ports found.")

                except Exception as e:
                    logger.error(f"Error during nmap scan for tenant {tenant_id}: {e}")
                
                await asyncio.sleep(60)

        try:
            await asyncio.gather(heartbeat_loop(), run_nmap_scan())
        except asyncio.CancelledError:
            logger.info(f"Worker for tenant {tenant_id} stopped.")
        except Exception as ex:
            logger.error(f"Worker for tenant {tenant_id} crashed: {ex}")

    async def main_orchestrator():
        while True:
            try:
                config = await client.get_config()
                sdk_api_keys = config.get("sdk_api_keys", {})

                # Main node heartbeat
                hb = Heartbeat(status="healthy", active_connections=5)
                await client.send_heartbeat(hb)

                # Manage tenant workers
                for tenant_id in list(sdk_api_keys.keys()):
                    sdk_key = sdk_api_keys[tenant_id]
                    if not sdk_key:
                        continue

                    existing_worker = active_tenant_tasks.get(tenant_id)
                    if existing_worker:
                        if existing_worker["sdk_key"] != sdk_key:
                            logger.info(f"Credentials changed for tenant {tenant_id}. Restarting worker...")
                            existing_worker["task"].cancel()
                            del active_tenant_tasks[tenant_id]

                    if tenant_id not in active_tenant_tasks:
                        task = asyncio.create_task(run_tenant_loop(tenant_id, sdk_key))
                        active_tenant_tasks[tenant_id] = {
                            "task": task,
                            "sdk_key": sdk_key
                        }

                # Stop removed tenants
                for tenant_id in list(active_tenant_tasks.keys()):
                    if tenant_id not in sdk_api_keys:
                        logger.info(f"Tenant {tenant_id} removed. Stopping worker...")
                        active_tenant_tasks[tenant_id]["task"].cancel()
                        del active_tenant_tasks[tenant_id]

            except Exception as e:
                logger.error(f"Error in main heartbeat_loop orchestrator: {e}")

            await asyncio.sleep(15)

    await main_orchestrator()

if __name__ == "__main__":
    asyncio.run(run_redrainbow_connector())
