import asyncio
import logging
import os
from sentinelx.client import SentinelXClient
from sentinelx.models import Heartbeat

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def run_unicloudops_connector():
    logger.info("Starting UniCloudOps Connector...")

    client = SentinelXClient(
        base_url=os.environ.get("SENTINELX_URL", "http://localhost:8000"),
        project_id=os.environ.get("SENTINELX_PROJECT_ID", "unicloudops_node"),
        api_key=os.environ.get("SENTINELX_API_KEY", "")
    )

    connected = False
    while not connected:
        try:
            if await client.register_project() and await client.authenticate():
                logger.info("Successfully connected UniCloudOps to SentinelX Mesh.")
                connected = True
            else:
                logger.error("Failed to connect UniCloudOps to SentinelX. Retrying in 5 seconds...")
                await asyncio.sleep(5)
        except Exception as e:
            logger.error(f"Error connecting UniCloudOps to SentinelX: {e}. Retrying in 5 seconds...")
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
                hb = Heartbeat(status="healthy", active_connections=150)
                await tenant_client.send_heartbeat(hb)
                await asyncio.sleep(30)

        try:
            await asyncio.gather(heartbeat_loop())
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
                hb = Heartbeat(status="healthy", active_connections=150)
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
    asyncio.run(run_unicloudops_connector())
