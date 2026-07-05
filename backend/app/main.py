import os
import logging
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy import text
from alembic.config import Config
from alembic import command

from app.core.database import engine
from app.api.routes import auth, projects, generate, files, preview

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def run_migrations() -> None:
    try:
        logger.info("Running database migrations...")
        alembic_cfg = Config("alembic.ini")
        command.upgrade(alembic_cfg, "head")
        logger.info("Database migrations completed successfully")
    except Exception as e:
        logger.error(f"Failed to run database migrations: {e}")


async def wait_for_db(max_retries=5, delay=2):
    for attempt in range(max_retries):
        try:
            async with engine.begin() as conn:
                await conn.execute(text("SELECT 1"))
            logger.info("Database connection successful")
            return True
        except Exception as e:
            logger.warning(
                f"DB not ready (attempt {attempt+1}/{max_retries}): {e}"
            )
            if attempt < max_retries - 1:
                await asyncio.sleep(delay)
    return False

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting AutoDev AI...")
    db_ready = await wait_for_db()
    if db_ready:
        run_migrations()
        logger.info("Database migrations completed")
    else:
        logger.error("Could not connect to database after retries")
    logger.info("AutoDev AI is running")
    yield
    logger.info("AutoDev AI shutting down...")


app = FastAPI(
    title="AutoDev AI",
    description="AI-powered code generation platform",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:8080",
        "http://127.0.0.1",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth.router,     prefix="/api/auth",    tags=["auth"])
app.include_router(projects.router, prefix="/api/projects",tags=["projects"])
app.include_router(generate.router, prefix="/api/generate",tags=["generate"])
app.include_router(files.router,    prefix="/api/files",   tags=["files"])
app.include_router(preview.router,  prefix="/api/preview", tags=["preview"])


# ── Exception handlers ─────────────────────────────────────────────────────────
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": str(exc.errors()), "body": str(exc.body)},
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
    )


# ── Health routes ──────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"status": "AutoDev AI is running"}


@app.get("/health")
async def health_check():
    db_status = "disconnected"
    try:
        async with engine.begin() as conn:
            result = await conn.execute(text("SELECT 1"))
            if result.scalar() == 1:
                db_status = "connected"
    except Exception:
        pass

    from datetime import datetime, timezone
    return {
        "status": "healthy" if db_status == "connected" else "unhealthy",
        "service": "AutoDev AI Backend",
        "version": "1.0.0",
        "database": db_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
