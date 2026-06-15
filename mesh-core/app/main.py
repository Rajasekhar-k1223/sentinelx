from fastapi import FastAPI
from app.api.v1 import projects, events
from app.services.incident_engine import incident_engine
import logging
import asyncio

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="SentinelX Mesh Core",
    description="Central orchestrator for the SentinelX Federated AI Security Mesh",
    version="0.1.0"
)

app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(events.router, prefix="/api/v1/events", tags=["events"])

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "mesh-core"}

@app.on_event("startup")
async def startup_event():
    logger.info("SentinelX Mesh Core starting up...")
    asyncio.create_task(incident_engine.start())

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("SentinelX Mesh Core shutting down...")
    incident_engine.stop()
