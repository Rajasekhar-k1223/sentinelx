from fastapi import FastAPI
import socketio
import logging
import asyncio
import redis.asyncio as redis
import json

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(title="SentinelX Real-Time Gateway")

# Create SocketIO server
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio, app)

# Connected nodes registry: sid -> project_id
connected_nodes = {}

@sio.event
async def connect(sid, environ, auth):
    # In a real app, validate JWT token from 'auth'
    if not auth or 'token' not in auth:
        logger.warning(f"Connection rejected for {sid}: No token provided.")
        raise socketio.exceptions.ConnectionRefusedError('Authentication failed')
    
    project_id = auth.get('project_id', 'unknown_node')
    connected_nodes[sid] = project_id
    logger.info(f"Node {project_id} connected via WebSockets. SID: {sid}")

@sio.event
async def disconnect(sid):
    project_id = connected_nodes.pop(sid, None)
    logger.info(f"Node {project_id} disconnected. SID: {sid}")

async def listen_for_commands():
    """Background task to listen to Redis PubSub for broadcast commands from mesh-core"""
    redis_client = redis.from_url("redis://localhost:6379")
    pubsub = redis_client.pubsub()
    await pubsub.subscribe("commands:broadcast")
    
    logger.info("Subscribed to Redis commands:broadcast channel.")
    
    while True:
        try:
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message:
                data = json.loads(message["data"].decode("utf-8"))
                target_project = data.get("target_project")
                command = data.get("command")
                payload = data.get("payload", {})
                
                logger.info(f"Broadcasting command '{command}' to {target_project or 'ALL'}")
                
                # If target is specific, we would filter by sid. For now, emit to all.
                await sio.emit('mesh_command', {
                    "command": command,
                    "payload": payload
                })
        except Exception as e:
            logger.error(f"Error in Redis subscriber loop: {e}")
            await asyncio.sleep(2)

@app.on_event("startup")
async def startup_event():
    logger.info("SentinelX Real-Time Gateway starting up...")
    asyncio.create_task(listen_for_commands())

# Run this file with: uvicorn app.main:socket_app --host 0.0.0.0 --port 8080
