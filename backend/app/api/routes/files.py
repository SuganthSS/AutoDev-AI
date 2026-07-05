import logging
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.models.user import User
from app.models.project import Project
from app.schemas.project import FileContentResponse, FileUpdateRequest
from app.api.deps import get_current_user
from app.services.file_service import build_file_tree, create_zip_in_memory

logger = logging.getLogger(__name__)

router = APIRouter()

# Extension → Monaco/CodeMirror language id mapping
EXTENSION_MAP = {
    ".c": "c",
    ".h": "c",
    ".java": "java",
    ".py": "python",
    ".md": "markdown",
    ".json": "json",
    ".xml": "xml",
    ".yml": "yaml",
    ".yaml": "yaml",
    ".txt": "plaintext",
    ".sh": "shell",
    ".sql": "sql",
    ".html": "html",
    ".css": "css",
    ".js": "javascript",
    ".ts": "typescript",
    ".toml": "toml",
    ".cfg": "ini",
    ".ini": "ini",
    ".gradle": "groovy",
}

FILENAME_MAP = {
    "Dockerfile": "dockerfile",
    "Makefile": "makefile",
    "Jenkinsfile": "groovy",
    "README.md": "markdown",
}


def _detect_language(path: str) -> str:
    """Detect the editor language for a given file path."""
    basename = os.path.basename(path)
    if basename in FILENAME_MAP:
        return FILENAME_MAP[basename]
    _, ext = os.path.splitext(basename)
    return EXTENSION_MAP.get(ext.lower(), "plaintext")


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


# ── File Tree ─────────────────────────────────────────────────────────────────

@router.get("/{project_id}/tree")
async def get_tree(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return a nested file/folder tree for the project."""
    project = await _get_owned_project(project_id, current_user, db)
    files = project.files or {}
    tree = build_file_tree(files)
    return {"tree": tree}


# ── Get File Content ──────────────────────────────────────────────────────────

@router.get("/{project_id}/file", response_model=FileContentResponse)
async def get_file(
    project_id: str,
    path: str = Query(..., description="Relative file path inside the project"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the content and detected language for a single file."""
    project = await _get_owned_project(project_id, current_user, db)
    files = project.files or {}

    if path not in files:
        raise HTTPException(status_code=404, detail="File not found")

    return {
        "path": path,
        "content": files[path],
        "language": _detect_language(path),
    }


# ── Update File Content ──────────────────────────────────────────────────────

@router.put("/{project_id}/file")
async def update_file(
    project_id: str,
    body: FileUpdateRequest,
    path: str = Query(..., description="Relative file path inside the project"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update the content of a single file in the project."""
    project = await _get_owned_project(project_id, current_user, db)

    files = dict(project.files) if project.files else {}
    files[path] = body.content
    project.files = files
    project.updated_at = datetime.now(timezone.utc)
    await db.commit()

    logger.info("File updated: %s in project %s", path, project_id)
    return {"message": "File updated successfully", "path": path}


# ── Download ZIP ──────────────────────────────────────────────────────────────

@router.get("/{project_id}/download")
async def download_project(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Download all project files as a .zip archive."""
    project = await _get_owned_project(project_id, current_user, db)

    if project.status != "ready" or not project.files:
        raise HTTPException(status_code=400, detail="Project is not ready for download")

    zip_buffer = create_zip_in_memory(project.files, project.name)

    logger.info("Project %s downloaded by user %s", project_id, current_user.email)
    return StreamingResponse(
        iter([zip_buffer.getvalue()]),
        media_type="application/zip",
        headers={
            "Content-Disposition": f"attachment; filename={project.name}.zip"
        },
    )
