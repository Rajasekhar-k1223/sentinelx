import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
import redis.asyncio as redis

# Relational DB (MySQL)
DATABASE_URL = os.getenv("DATABASE_URL", "mysql+aiomysql://root:root@mysql:3306/sentinelx")

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

Base = declarative_base()

class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(255), unique=True, index=True)
    api_key_hash = Column(String(255)) # For SentinelX internal SDK auth
    saas_api_key = Column(String(255), nullable=True) # For Monitorix SaaS external API auth
    is_active = Column(Boolean, default=True)
    last_heartbeat = Column(DateTime, default=datetime.utcnow)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True)
    password_hash = Column(String(255))
    role = Column(String(50), default="admin") # "superadmin" or "admin"
    project_id = Column(String(255), nullable=True) # Assigned tenant. Null for superadmin.

class TenantProjectKey(Base):
    __tablename__ = "tenant_project_keys"
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(String(255), index=True)
    project_id = Column(String(255), index=True)
    saas_api_key = Column(String(255), nullable=True)
    sdk_api_key = Column(String(255), nullable=True)



# MongoDB Connection
MONGO_URL = os.getenv("MONGO_URL", "mongodb://root:root@mongodb:27017")
mongo_client = None
mongo_db = None

def get_mongo_db():
    return mongo_db

# Redis Connection
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
redis_client = None

def get_redis():
    return redis_client

async def init_db():
    # Initialize MySQL schema
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # Initialize MongoDB client
    global mongo_client, mongo_db
    mongo_client = AsyncIOMotorClient(MONGO_URL)
    mongo_db = mongo_client.sentinelx
    
    # Initialize Redis client
    global redis_client
    redis_client = redis.from_url(REDIS_URL, encoding="utf8", decode_responses=True)

async def close_db():
    global mongo_client, redis_client
    if mongo_client:
        mongo_client.close()
    if redis_client:
        await redis_client.close()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
