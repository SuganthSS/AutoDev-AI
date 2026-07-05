from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


# ── Project Schemas ───────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    language: str
    requirements: str


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: Optional[str] = None
    language: str
    status: str
    created_at: datetime


class ProjectDetailResponse(ProjectResponse):
    model_config = ConfigDict(from_attributes=True)

    files: Dict[str, str] = {}
    analysis: Optional[Dict[str, Any]] = None
    docker_container_id: Optional[str] = None
    docker_port: Optional[int] = None
    updated_at: Optional[datetime] = None


# ── Chat Schemas ──────────────────────────────────────────────────────────────

class ChatMessageCreate(BaseModel):
    content: str


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: str
    content: str
    created_at: datetime


# ── Analyze Schemas ───────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    project_id: Optional[str] = None
    requirements: str
    language: str


class AnalyzeResponse(BaseModel):
    project_type: str
    project_name: Optional[str] = None
    features: List[str]
    entities: List[str]
    complexity: Optional[str] = None
    tech_stack: str
    assumptions: List[str]
    language: str
    entry_point: Optional[str] = None
    estimated_files: Optional[int] = None


# ── Plan Schemas ──────────────────────────────────────────────────────────────

class Task(BaseModel):
    id: Optional[int] = None
    name: str
    description: str
    files_to_create: List[str]
    depends_on: Optional[List[int]] = []


class BuildInstructions(BaseModel):
    compile_command: Optional[str] = None
    run_command: Optional[str] = None
    dockerfile_base: Optional[str] = None


class PlanRequest(BaseModel):
    project_id: Optional[str] = None
    # analysis can be omitted; backend falls back to DB if absent
    analysis: Optional[Dict[str, Any]] = None


class PlanResponse(BaseModel):
    project_name: Optional[str] = None
    language: Optional[str] = None
    total_files: Optional[int] = None
    tasks: List[Task]
    build_instructions: Optional[BuildInstructions] = None


# ── Generate Schemas ──────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    project_id: str
    # analysis and plan can be omitted; backend falls back to DB analysis if absent
    analysis: Optional[Dict[str, Any]] = None
    plan: Dict[str, Any]


class ModifyRequest(BaseModel):
    project_id: str
    instruction: str


# ── File Schemas ──────────────────────────────────────────────────────────────

class FileContentResponse(BaseModel):
    path: str
    content: str
    language: str


class FileUpdateRequest(BaseModel):
    content: str


# ── Preview Schemas ───────────────────────────────────────────────────────────

class PreviewStatusResponse(BaseModel):
    running: bool
    port: Optional[int] = None


class PreviewStartResponse(BaseModel):
    running: bool
    port: int
    url: str
