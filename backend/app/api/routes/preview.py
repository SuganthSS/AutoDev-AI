import logging
import os

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db, SessionLocal
from app.models.user import User
from app.models.project import Project
from app.schemas.project import PreviewStartResponse, PreviewStatusResponse
from app.api.deps import get_current_user
from app.core.config import settings
from app.services.file_service import write_project_to_disk, cleanup_project_folder
from app.services.docker_service import (
    build_and_run,
    stop_container,
    get_container_status,
    stream_build_logs,
)

logger = logging.getLogger(__name__)

router = APIRouter()


# ── Helper ────────────────────────────────────────────────────────────────────

async def _get_owned_project(
    project_id: str,
    current_user: User,
    db: AsyncSession,
) -> Project:
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if str(project.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")
    return project


# ── Start Preview ─────────────────────────────────────────────────────────────

@router.post("/{project_id}/start", response_model=PreviewStartResponse)
async def start_preview(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Build and run the project inside a Docker container."""
    project = await _get_owned_project(project_id, current_user, db)

    if project.status != "ready":
        raise HTTPException(status_code=400, detail="Project is not ready for preview")

    # If a container is already running, return existing port
    if project.docker_container_id:
        try:
            if get_container_status(project.docker_container_id):
                return {
                    "running": True,
                    "port": project.docker_port,
                    "url": f"http://localhost:{project.docker_port}",
                }
        except Exception:
            pass  # container gone — fall through to create a new one

    folder_path = write_project_to_disk(str(project_id), project.files)
    host_folder = os.path.join(settings.HOST_PROJECTS_PATH, str(project_id))

    try:
        container_id, port = await build_and_run(str(project_id), host_folder)
        project.docker_container_id = container_id
        project.docker_port = port
        await db.commit()
        logger.info("Preview started for project %s on port %d", project_id, port)
        return {"running": True, "port": port, "url": f"http://localhost:{port}"}
    except RuntimeError as e:
        if "Docker is not running" in str(e):
            raise HTTPException(
                status_code=503,
                detail="Docker is not running. Start Docker Desktop to use live preview.",
            )
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Stop Preview ──────────────────────────────────────────────────────────────

@router.post("/{project_id}/stop")
async def stop_preview(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Stop the running Docker container for this project."""
    project = await _get_owned_project(project_id, current_user, db)

    if not project.docker_container_id:
        return {"message": "No container running"}

    try:
        await stop_container(project.docker_container_id)
    except RuntimeError as e:
        if "Docker is not running" in str(e):
            raise HTTPException(
                status_code=503,
                detail="Docker is not running. Start Docker Desktop to use live preview.",
            )
        raise HTTPException(status_code=500, detail=str(e))

    cleanup_project_folder(str(project_id))
    project.docker_container_id = None
    project.docker_port = None
    await db.commit()

    logger.info("Preview stopped for project %s", project_id)
    return {"message": "Preview stopped successfully"}


# ── Status ────────────────────────────────────────────────────────────────────

@router.get("/{project_id}/status", response_model=PreviewStatusResponse)
async def preview_status(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check whether a Docker container is running for this project."""
    project = await _get_owned_project(project_id, current_user, db)

    if not project.docker_container_id:
        return {"running": False, "port": None}

    try:
        running = get_container_status(project.docker_container_id)
    except RuntimeError as e:
        if "Docker is not running" in str(e):
            raise HTTPException(
                status_code=503,
                detail="Docker is not running. Start Docker Desktop to use live preview.",
            )
        raise HTTPException(status_code=500, detail=str(e))

    return {"running": running, "port": project.docker_port if running else None}


# ── WebSocket: Build Logs ─────────────────────────────────────────────────────

@router.websocket("/ws/{project_id}/logs")
async def websocket_logs(websocket: WebSocket, project_id: str):
    """
    Stream Docker build + run logs to the client over a WebSocket.
    Sends 'READY:{port}' when the container is up.
    """
    await websocket.accept()

    # Fetch project inside an independent session (WS has no Depends injection)
    async with SessionLocal() as db:
        result = await db.execute(select(Project).where(Project.id == project_id))
        project = result.scalars().first()

    if not project or not project.files:
        await websocket.send_text("Error: project not found or has no files")
        await websocket.close()
        return

    folder_path = write_project_to_disk(str(project_id), project.files)
    host_folder = os.path.join(settings.HOST_PROJECTS_PATH, str(project_id))

    try:
        async for log_line in stream_build_logs(str(project_id), host_folder):
            await websocket.send_text(log_line)

        # After build completes, report the port
        async with SessionLocal() as db:
            result = await db.execute(select(Project).where(Project.id == project_id))
            refreshed = result.scalars().first()
            port = refreshed.docker_port if refreshed else None

        if port:
            await websocket.send_text(f"READY:{port}")

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected for project %s", project_id)
    except RuntimeError as e:
        if "Docker is not running" in str(e):
            await websocket.send_text("Error: Docker is not running. Please start Docker Desktop.")
        else:
            await websocket.send_text(f"Error: {str(e)}")
    except Exception as e:
        await websocket.send_text(f"Error: {str(e)}")
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
