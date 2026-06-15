import asyncio
import logging
import os
import httpx
import os
from sentinelx.client import SentinelXClient
from sentinelx.models import Heartbeat, AttackAlert, SecurityEvent

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def run_monitorix_connector():
    logger.info("Starting Monitorix Defensive EDR...")

    client = SentinelXClient(
        base_url=os.environ.get("SENTINELX_URL", "http://localhost:8000"),
        project_id=os.environ.get("SENTINELX_PROJECT_ID", "monitorix_node"),
        api_key=os.environ.get("SENTINELX_API_KEY", "")
    )

    connected = False
    retries = 30
    while not connected and retries > 0:
        try:
            if await client.register_project() and await client.authenticate():
                logger.info("Successfully connected to SentinelX Mesh.")
                connected = True
                break
        except Exception as e:
            logger.warning(f"Waiting for SentinelX backend connection... ({retries} retries left): {e}")
        await asyncio.sleep(2)
        retries -= 1

    if not connected:
        logger.error("Failed to connect to SentinelX. Entering local fail-safe mode.")
        return

    active_tenant_tasks = {} # tenant_id -> { "task": task, "sdk_key": sdk_key, "saas_key": saas_key }

    async def run_tenant_loop(tenant_id, sdk_key, saas_key):
        logger.info(f"Starting worker for tenant {tenant_id}...")
        tenant_client = SentinelXClient(
            base_url=client.base_url,
            project_id=f"{tenant_id}_{client.project_id}",
            api_key=sdk_key
        )
        
        # Register and authenticate for this tenant
        try:
            await tenant_client.register_project()
            await tenant_client.authenticate()
            logger.info(f"Tenant {tenant_id} authenticated with SentinelX.")
        except Exception as ex:
            logger.error(f"Tenant {tenant_id} authentication failed: {ex}")
            return

        # Start the WebSocket command listener for this tenant!
        ws_task = asyncio.create_task(tenant_command_listener(tenant_client, tenant_id))
        
        # Heartbeat and agent fetch loop
        import random
        saas_url = "https://api.monitorix.co.in"
        try:
            while True:
                hb = Heartbeat(status="healthy", active_connections=42)
                await tenant_client.send_heartbeat(hb)
                
                # Fetch agents using tenant's saas_key
                agent_list = []
                try:
                    async with httpx.AsyncClient(verify=False) as http_client:
                        response = await http_client.get(
                            f"{saas_url}/api/agents",
                            headers={"Authorization": f"Bearer {saas_key}"}
                        )
                        if response.status_code == 200:
                            agents = response.json()
                            if isinstance(agents, dict):
                                agent_list = agents.get("data", agents.get("items", []))
                            else:
                                agent_list = agents
                            logger.info(f"Successfully fetched {len(agent_list)} agents from Monitorix SaaS for tenant {tenant_id}.")
                        else:
                            logger.warning(f"Failed to fetch agents for tenant {tenant_id}. Status: {response.status_code}.")
                except Exception as e:
                    logger.error(f"Error connecting to Monitorix SaaS for tenant {tenant_id}: {e}.")

                try:
                    for agent in agent_list[:10]:
                        event = SecurityEvent(
                            event_id=f"evt-{random.randint(1000, 9999)}",
                            event_type="endpoint_telemetry",
                            severity="LOW",
                            details={
                                "endpoint": agent.get("hostname", agent.get("name", "unknown_agent")),
                                "os": agent.get("os_type", agent.get("os", "windows")),
                                "user": "system",
                                "process": "monitorix_agent",
                                "agent_id": agent.get("agentId", agent.get("agent_id", str(agent.get("id", "")))),
                                "status": agent.get("status", "Online")
                            },
                            tenant_id=tenant_id
                        )
                        await tenant_client.send_security_event(event)
                        logger.info(f"Forwarded agent telemetry for {event.details['endpoint']} (tenant: {tenant_id}) to SentinelX")
                except Exception as e:
                    logger.error(f"Error forwarding agent telemetry for tenant {tenant_id}: {e}")
                    
                await asyncio.sleep(30)
        except asyncio.CancelledError:
            logger.info(f"Worker for tenant {tenant_id} stopped.")
            ws_task.cancel()
        except Exception as ex:
            logger.error(f"Worker for tenant {tenant_id} crashed: {ex}")
            ws_task.cancel()

    async def tenant_command_listener(tenant_client, tenant_id):
        ws_url = tenant_client.base_url.replace("http://", "ws://").replace("https://", "wss://") + f"/ws/commands/{tenant_client.project_id}"
        import websockets
        import json
        
        while True:
            try:
                logger.info(f"Tenant {tenant_id} connecting to C2 WebSocket at {ws_url}...")
                async with websockets.connect(ws_url) as ws:
                    logger.info(f"Tenant {tenant_id} connected to C2 WebSocket.")
                    while True:
                        msg_str = await ws.recv()
                        msg = json.loads(msg_str)
                        if msg.get("command") == "execute":
                            payload = msg.get("payload", {})
                            cmd_id = payload.get("cmd_id")
                            cmd = payload.get("cmd", "")
                            logger.info(f"Tenant {tenant_id} received C2 command [{cmd_id}]: {cmd}")
                            
                            # Execute command
                            try:
                                proc = await asyncio.create_subprocess_shell(
                                    cmd,
                                    stdout=asyncio.subprocess.PIPE,
                                    stderr=asyncio.subprocess.PIPE
                                )
                                stdout, stderr = await proc.communicate()
                                output = stdout.decode('utf-8') + stderr.decode('utf-8')
                                if not output.strip():
                                    output = f"Command '{cmd}' executed with exit code {proc.returncode}."
                            except Exception as ex:
                                output = f"Execution error: {str(ex)}"
                                
                            # Post result back to backend
                            logger.info(f"Tenant {tenant_id} sending response for [{cmd_id}]...")
                            await tenant_client._signed_request("POST", "/api/commands/response", {
                                "cmd_id": cmd_id,
                                "output": output
                            })
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Tenant {tenant_id} WebSocket C2 error: {e}. Reconnecting in 5 seconds...")
                await asyncio.sleep(5)

    async def heartbeat_loop():
        while True:
            try:
                config = await client.get_config()
                saas_api_keys = config.get("saas_api_keys", {})
                sdk_api_keys = config.get("sdk_api_keys", {})

                # Send heartbeat for the main node itself
                hb = Heartbeat(status="healthy", active_connections=42)
                await client.send_heartbeat(hb)

                # Manage tenant workers
                for tenant_id in list(sdk_api_keys.keys()):
                    sdk_key = sdk_api_keys[tenant_id]
                    saas_key = saas_api_keys.get(tenant_id)
                    if not sdk_key or not saas_key:
                        continue

                    # If keys changed or worker doesn't exist, start/restart it
                    existing_worker = active_tenant_tasks.get(tenant_id)
                    if existing_worker:
                        if existing_worker["sdk_key"] != sdk_key or existing_worker["saas_key"] != saas_key:
                            logger.info(f"Credentials changed for tenant {tenant_id}. Restarting worker...")
                            existing_worker["task"].cancel()
                            del active_tenant_tasks[tenant_id]

                    if tenant_id not in active_tenant_tasks:
                        task = asyncio.create_task(run_tenant_loop(tenant_id, sdk_key, saas_key))
                        active_tenant_tasks[tenant_id] = {
                            "task": task,
                            "sdk_key": sdk_key,
                            "saas_key": saas_key
                        }

                # Stop workers for removed tenants
                for tenant_id in list(active_tenant_tasks.keys()):
                    if tenant_id not in sdk_api_keys:
                        logger.info(f"Tenant {tenant_id} removed. Stopping worker...")
                        active_tenant_tasks[tenant_id]["task"].cancel()
                        del active_tenant_tasks[tenant_id]
            except Exception as e:
                logger.error(f"Error in main heartbeat_loop orchestrator: {e}")

            await asyncio.sleep(15)

    async def tail_log_file():
        log_file = os.path.join(os.path.dirname(__file__), "dummy_auth.log")
        logger.info(f"Monitorix is actively watching log file: {log_file}")
        
        if not os.path.exists(log_file):
            with open(log_file, "w") as f:
                f.write("# Dummy Log\n")

        with open(log_file, "r") as f:
            f.seek(0, 2)
            while True:
                line = f.readline()
                if not line:
                    await asyncio.sleep(1)
                    continue

                line = line.strip()
                logger.debug(f"New log entry: {line}")

                if "SQL_INJECTION" in line:
                    logger.error("🚨 SQL Injection Attempt Detected in Logs!")
                    alert = AttackAlert(
                        attack_type="sql_injection",
                        source_ip="Unknown (Local File Edit)",
                        target_entity="auth_database",
                        payload_sample=line
                    )
                    await client.send_attack_alert(alert)
                    logger.info("Alert dispatched to SentinelX Brain.")

                elif "BRUTE_FORCE" in line:
                    logger.error("🚨 Brute Force Attempt Detected in Logs!")
                    alert = AttackAlert(
                        attack_type="brute_force",
                        source_ip="Unknown (Local File Edit)",
                        target_entity="ssh_service",
                        payload_sample=line
                    )
                    await client.send_attack_alert(alert)
                    logger.info("Alert dispatched to SentinelX Brain.")

    async def command_listener_loop():
        ws_url = client.base_url.replace("http://", "ws://").replace("https://", "wss://") + f"/ws/commands/{client.project_id}"
        import websockets
        import json
        
        while True:
            try:
                logger.info(f"Connecting to C2 WebSocket at {ws_url}...")
                async with websockets.connect(ws_url) as ws:
                    logger.info("Connected to C2 WebSocket.")
                    while True:
                        msg_str = await ws.recv()
                        msg = json.loads(msg_str)
                        if msg.get("command") == "execute":
                            payload = msg.get("payload", {})
                            cmd_id = payload.get("cmd_id")
                            cmd = payload.get("cmd", "")
                            logger.info(f"Received C2 command [{cmd_id}]: {cmd}")
                            
                            try:
                                proc = await asyncio.create_subprocess_shell(
                                    cmd,
                                    stdout=asyncio.subprocess.PIPE,
                                    stderr=asyncio.subprocess.PIPE
                                )
                                stdout, stderr = await proc.communicate()
                                output = stdout.decode('utf-8') + stderr.decode('utf-8')
                                if not output.strip():
                                    output = f"Command '{cmd}' executed with exit code {proc.returncode}."
                            except Exception as ex:
                                output = f"Execution error: {str(ex)}"
                                
                            logger.info(f"Sending response for [{cmd_id}]...")
                            await client._signed_request("POST", "/api/commands/response", {
                                "cmd_id": cmd_id,
                                "output": output
                            })
            except Exception as e:
                logger.error(f"WebSocket C2 connection error: {e}. Reconnecting in 5 seconds...")
                await asyncio.sleep(5)

    await asyncio.gather(
        heartbeat_loop(),
        tail_log_file(),
        command_listener_loop()
    )


if __name__ == "__main__":
    asyncio.run(run_monitorix_connector())
