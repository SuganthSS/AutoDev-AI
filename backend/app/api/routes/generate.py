import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.config import settings
from app.models.user import User
from app.models.project import Project, ChatMessage
from app.schemas.project import (
    AnalyzeRequest,
    AnalyzeResponse,
    PlanRequest,
    PlanResponse,
    GenerateRequest,
    ModifyRequest,
    ProjectDetailResponse,
)
from app.api.deps import get_current_user
from app.services.gemini_service import (
    analyze_requirements,
    generate_plan,
    generate_code,
    generate_readme,
    modify_project,
)

logger = logging.getLogger(__name__)

router = APIRouter()


# ── Helper ────────────────────────────────────────────────────────────────────

async def _get_owned_project(
    project_id: str,
    current_user: User,
    db: AsyncSession,
) -> Project:
    """Fetch a project and verify it belongs to the current user."""
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if str(project.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")
    return project


# ── Analyze ───────────────────────────────────────────────────────────────────

@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze(
    req: AnalyzeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze requirements using Gemini and persist the analysis result."""
    if req.language not in settings.supported_languages_list:
        raise HTTPException(status_code=400, detail="Unsupported language")

    project: Optional[Project] = None
    if req.project_id:
        project = await _get_owned_project(req.project_id, current_user, db)
        project.status = "analyzing"
        await db.commit()

    logger.info("Analyzing requirements for language=%s", req.language)
    analysis: Dict[str, Any] = await analyze_requirements(req.requirements, req.language)

    # Persist analysis to DB so subsequent steps can use it as fallback
    if project is not None:
        project.analysis = analysis
        project.status = "planning"
        await db.commit()

    return analysis


# ── Plan ──────────────────────────────────────────────────────────────────────

@router.post("/plan", response_model=PlanResponse)
async def plan(
    req: PlanRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate an implementation plan from a prior analysis."""
    project: Optional[Project] = None
    analysis_data: Optional[Dict[str, Any]] = req.analysis

    if req.project_id:
        project = await _get_owned_project(req.project_id, current_user, db)
        project.status = "planning"
        await db.commit()

        # Fallback: use persisted analysis if not provided in request
        if not analysis_data and project.analysis:
            logger.info("Using persisted analysis from DB for project %s", project.id)
            analysis_data = dict(project.analysis)

    if not analysis_data:
        raise HTTPException(status_code=400, detail="analysis is required (not found in request or DB)")

    logger.info("Generating plan")
    plan_data = await generate_plan(analysis_data)
    return plan_data


# ── Code Generation ───────────────────────────────────────────────────────────

@router.post("/code", response_model=ProjectDetailResponse)
async def code(
    req: GenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate complete source code for all files in the plan."""
    project = await _get_owned_project(req.project_id, current_user, db)

    # Resolve analysis: request body → persisted DB value
    analysis_data: Optional[Dict[str, Any]] = req.analysis
    if not analysis_data and project.analysis:
        logger.info("Using persisted analysis from DB for project %s", project.id)
        analysis_data = dict(project.analysis)

    if not analysis_data:
        raise HTTPException(status_code=400, detail="analysis is required (not found in request or DB)")

    project.status = "generating"
    await db.commit()

    logger.info("Generating code for project %s", project.id)
    files = await generate_code(analysis_data, req.plan)

    # Generate a README and add it to the file set
    try:
        readme = await generate_readme(analysis_data, files)
        files["README.md"] = readme
    except Exception as e:
        logger.warning("README generation failed, skipping: %s", e)

    project.files = files
    project.status = "ready"
    # Persist analysis if not already saved
    if not project.analysis:
        project.analysis = analysis_data
    project.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(project)

    logger.info("Code generation complete: %d files for project %s", len(files), project.id)
    return project


# ── Modify ────────────────────────────────────────────────────────────────────

@router.post("/modify")
async def modify(
    req: ModifyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Modify an existing project based on a natural-language instruction."""
    project = await _get_owned_project(req.project_id, current_user, db)

    if project.status != "ready":
        raise HTTPException(status_code=400, detail="Project not ready for modification")

    existing_files = dict(project.files) if project.files else {}

    logger.info("Modifying project %s: %s", project.id, req.instruction[:80])
    changed_files = await modify_project(existing_files, req.instruction, project.language)

    # Merge changes into existing files
    for filepath, content in changed_files.items():
        existing_files[filepath] = content

    project.files = existing_files
    project.updated_at = datetime.now(timezone.utc)
    await db.commit()

    # Persist chat history
    user_msg = ChatMessage(
        project_id=project.id,
        role="user",
        content=req.instruction,
    )
    assistant_msg = ChatMessage(
        project_id=project.id,
        role="assistant",
        content=f"Modified {len(changed_files)} files: {', '.join(changed_files.keys())}",
    )
    db.add(user_msg)
    db.add(assistant_msg)
    await db.commit()

    logger.info("Modification complete: %d files changed", len(changed_files))
    return {
        "modified_files": list(changed_files.keys()),
        "files": existing_files,
        "message": f"Successfully modified {len(changed_files)} files",
    }
