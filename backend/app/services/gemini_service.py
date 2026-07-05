import asyncio
import json
import logging
from typing import Any

from openai import AsyncOpenAI
from fastapi import HTTPException

from app.core.config import settings

logger = logging.getLogger(__name__)

# ── Configure xAI (OpenAI-compatible) ────────────────────────────────────────
client = AsyncOpenAI(
    api_key=settings.GEMINI_API_KEY,
    base_url="https://api.groq.com/openai/v1"
)
logger.info(f"DEBUG API KEY: '{settings.GEMINI_API_KEY[:10]}...' length={len(settings.GEMINI_API_KEY)}")
model = "llama-3.3-70b-versatile"

# ── Helper Functions ──────────────────────────────────────────────────────────

def _clean_json_response(response_text: str) -> str:
    """Strip markdown code fences and whitespace from a response."""
    if not response_text:
        return ""
    text = response_text.strip()
    if text.startswith("```"):
        # Remove opening fence (```json or ```)
        first_newline = text.find("\n")
        if first_newline != -1:
            text = text[first_newline + 1:]
        # Remove closing fence
        if text.rstrip().endswith("```"):
            text = text.rstrip()[:-3].rstrip()
    return text.strip()


async def _parse_json_with_retry(response_text: str, original_prompt: str) -> dict:
    """Try to parse JSON, retrying once with a stricter prompt if it fails."""
    cleaned = _clean_json_response(response_text)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        logger.warning("First JSON parse attempt failed — retrying with stricter prompt")

    retry_prompt = (
        original_prompt
        + "\n\nYour previous response could not be parsed as JSON. "
        "Return ONLY a valid JSON object with no extra text."
    )
    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": retry_prompt}],
            temperature=0.3,
        )
        retry_response_text = completion.choices[0].message.content
        retry_cleaned = _clean_json_response(retry_response_text)
        return json.loads(retry_cleaned)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="AI service failed to return valid JSON after retry",
        )
    except Exception as e:
        _handle_gemini_error(e)


def _handle_gemini_error(e: Exception) -> None:
    """Translate SDK exceptions to FastAPI HTTPExceptions."""
    error_str = str(e).lower()
    if "api_key" in error_str or "api key" in error_str or "invalid" in error_str or "unauthorized" in error_str:
        raise HTTPException(
            status_code=500,
            detail="Invalid API key. Check your GEMINI_API_KEY in .env",
        )
    if "quota" in error_str or "rate" in error_str or "429" in error_str:
        raise HTTPException(
            status_code=429,
            detail="API quota exceeded. Try again later.",
        )
    raise HTTPException(status_code=500, detail=f"API error: {str(e)}")


# ── Method 1: analyze_requirements ───────────────────────────────────────────

async def analyze_requirements(requirements: str, language: str) -> dict:
    """
    Analyze plain-English project requirements and extract structured info.
    Returns a dict with project_type, features, entities, tech_stack, etc.
    """
    valid_languages = settings.supported_languages_list
    if language not in valid_languages:
        raise HTTPException(
            status_code=400,
            detail=f"Language must be one of: {', '.join(valid_languages)}",
        )

    logger.info("Analyzing requirements for language: %s", language)

    prompt = f"""
You are an expert software architect for AutoDev AI.
Analyze the following project requirements and extract structured
information. You must respond with ONLY a valid JSON object, no markdown,
no backticks, no explanation, just pure JSON.

Requirements: {requirements}
Programming Language: {language}

Return this exact JSON structure:
{{
  "project_type": "type of project (e.g. CLI application, library, web scraper, data processor, student management system)",
  "project_name": "a short clean name for the project in snake_case",
  "features": ["feature 1", "feature 2", "feature 3"],
  "entities": ["entity 1", "entity 2"],
  "complexity": "simple | medium | complex",
  "tech_stack": "description of what will be used based on the language",
  "assumptions": ["assumption 1", "assumption 2"],
  "language": "{language}",
  "entry_point": "main file name e.g. main.c or Main.java or main.py",
  "estimated_files": 5
}}

Rules:
- language must be exactly one of: c, java, python
- features must be a list of at least 3 specific features
- entities are the main data structures or classes needed
- be specific and detailed based on the requirements
- assumptions are things not mentioned but needed to build the project
"""

    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        response_text = completion.choices[0].message.content
    except Exception as e:
        _handle_gemini_error(e)

    result = await _parse_json_with_retry(response_text, prompt)

    if result.get("language") not in valid_languages:
        result["language"] = language

    logger.info("Requirements analysis complete for project: %s", result.get("project_name"))
    return result


# ── Method 2: generate_plan ───────────────────────────────────────────────────

async def generate_plan(analysis: dict) -> dict:
    """
    Turn the structured analysis into a sequenced implementation plan.
    Returns a dict with tasks and build instructions.
    """
    project_name = analysis.get("project_name", "project")
    language = analysis.get("language", "python")
    logger.info("Generating plan for project: %s", project_name)

    prompt = f"""
You are an expert software architect for AutoDev AI.
Based on this project analysis, create a detailed implementation plan.
You must respond with ONLY a valid JSON object, no markdown, no backticks,
no explanation, just pure JSON.

Project Analysis:
{json.dumps(analysis, indent=2)}

Return this exact JSON structure:
{{
  "project_name": "{project_name}",
  "language": "{language}",
  "total_files": 6,
  "tasks": [
    {{
      "id": 1,
      "name": "task name",
      "description": "what this task does",
      "files_to_create": ["filepath1", "filepath2"],
      "depends_on": []
    }}
  ],
  "build_instructions": {{
    "compile_command": "command to compile the project",
    "run_command": "command to run the project",
    "dockerfile_base": "appropriate Docker base image"
  }}
}}

Rules for tasks based on language:

For C projects, tasks should cover:
- Header files (.h) for data structures and function declarations
- Implementation files (.c) for each module
- main.c as entry point
- Makefile for compilation
- Dockerfile using gcc:13-bookworm base image
- README.md

For Java projects, tasks should cover:
- Main class file
- Model/entity classes
- Service/logic classes
- Utility classes
- pom.xml or build.gradle
- Dockerfile using maven:3.9-eclipse-temurin-17-alpine base image
- README.md

For Python projects, tasks should cover:
- main.py as entry point
- Module files for each feature
- models.py or data classes
- utils.py for helpers
- requirements.txt
- Dockerfile using python:3.11-slim base image
- README.md

Make tasks logical and sequential. Each task should be independently meaningful.
"""

    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        response_text = completion.choices[0].message.content
    except Exception as e:
        _handle_gemini_error(e)

    result = await _parse_json_with_retry(response_text, prompt)
    logger.info(
        "Plan generated: %d tasks, %d total files",
        len(result.get("tasks", [])),
        result.get("total_files", 0),
    )
    return result


# ── Method 3: generate_code ───────────────────────────────────────────────────

async def generate_code(analysis: dict, plan: dict) -> dict:
    """
    Generate complete source code for every file in the implementation plan.
    Returns a dict mapping file paths to their full content strings.
    """
    language = analysis.get("language", "python")
    total_files = plan.get("total_files", 0)
    logger.info("Generating code for %d files in %s", total_files, language)

    prompt = f"""
You are an expert {language} developer for AutoDev AI.
Generate the COMPLETE source code for this project.
You must respond with ONLY a valid JSON object, no markdown, no backticks,
no explanation, just pure JSON.

Project Analysis:
{json.dumps(analysis, indent=2)}

Implementation Plan:
{json.dumps(plan, indent=2)}

Return this exact JSON structure where each key is a file path and
each value is the complete file content as a string:
{{
  "filepath/filename.ext": "complete file content here",
  "filepath/filename2.ext": "complete file content here"
}}

CRITICAL RULES:
IMPORTANT: In any Dockerfile you generate, never use openjdk images. For Java projects: always use 'maven:3.9-eclipse-temurin-17-alpine' as the base image. Never use eclipse-temurin alone when Maven is needed.
1. Generate EVERY file listed in the plan — do not skip any file
2. Each file must contain COMPLETE working code — no placeholders,
   no TODO comments, no "implement this later"
3. The code must actually work and compile/run without errors
4. Follow the language strictly:

For C:
- Use proper header guards in .h files (#ifndef #define #endif)
- Include all necessary standard library headers
- Implement all functions declared in headers
- main.c must have a complete main() function
- Makefile must correctly compile all .c files
- Dockerfile: FROM gcc:13-bookworm, COPY, RUN make, CMD for the compiled binary
- Use structs for data structures
- Handle memory allocation and deallocation properly
- Add meaningful comments explaining the code

For Java:
- Use proper package structure
- Each class in its own file
- Follow Java naming conventions (PascalCase for classes)
- Main class must have public static void main(String[] args)
- pom.xml must be valid with correct dependencies
- Dockerfile must strictly follow this pattern:
  FROM maven:3.9-eclipse-temurin-17-alpine
  WORKDIR /app
  COPY pom.xml .
  RUN mvn dependency:go-offline
  COPY src ./src
  RUN mvn package -DskipTests
  CMD ["java", "-jar", "target/app.jar"]
- Use proper OOP principles
- Add Javadoc comments for classes and methods

For Python:
- Follow PEP 8 style guidelines
- Use type hints
- main.py must have if __name__ == "__main__": block
- requirements.txt must list all pip packages used
- Dockerfile: FROM python:3.11-slim, COPY requirements.txt, RUN pip install, COPY ., CMD ["python", "main.py"]
- Use classes and functions properly
- Add docstrings for all functions and classes

5. The Dockerfile in the generated project must correctly build and run the application
6. README.md must include:
   - Project description
   - Features list
   - How to compile and run (with exact commands)
   - Project structure explanation
   - Sample usage/output

Generate complete, production-quality code that actually works.
"""

    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        response_text = completion.choices[0].message.content
    except Exception as e:
        _handle_gemini_error(e)

    result = await _parse_json_with_retry(response_text, prompt)

    # Ensure all values are strings (file contents)
    sanitized: dict[str, str] = {}
    for path, content in result.items():
        sanitized[path] = content if isinstance(content, str) else json.dumps(content)

    logger.info("Code generation complete: %d files generated", len(sanitized))
    return sanitized


# ── Method 4: modify_project ──────────────────────────────────────────────────

async def modify_project(
    existing_files: dict,
    instruction: str,
    language: str,
) -> dict:
    """
    Modify only the files that need to change based on the user's instruction.
    Returns a dict of only the changed/new files with their full content.
    """
    logger.info("Modifying project based on instruction: %s", instruction[:80])

    prompt = f"""
You are an expert {language} developer for AutoDev AI.
The user wants to modify their existing project.
You must respond with ONLY a valid JSON object, no markdown, no backticks,
no explanation, just pure JSON.

Existing project files:
{json.dumps(list(existing_files.keys()), indent=2)}

User instruction: {instruction}

Existing file contents:
{json.dumps(existing_files, indent=2)}

Return ONLY the files that need to be created or modified as a JSON object:
{{
  "filepath/filename.ext": "complete new file content"
}}

Rules:
1. Only return files that actually need to change
2. If a new file needs to be created include it
3. If an existing file needs to change include the COMPLETE new content
4. Do not return files that do not need to change
5. The modified code must work correctly with the unchanged files
6. Follow {language} best practices and style
7. Make sure the change is complete and functional
"""

    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        response_text = completion.choices[0].message.content
    except Exception as e:
        _handle_gemini_error(e)

    result = await _parse_json_with_retry(response_text, prompt)
    logger.info("Project modification complete: %d files changed", len(result))
    return result


# ── Method 5: generate_readme ─────────────────────────────────────────────────

async def generate_readme(analysis: dict, files: dict) -> str:
    """
    Generate a comprehensive README.md for the project.
    Returns raw markdown string.
    """
    logger.info("Generating README for project: %s", analysis.get("project_name"))

    prompt = f"""
You are a technical writer for AutoDev AI.
Generate a comprehensive README.md for this project.
Return ONLY the raw markdown content, no extra explanation.

Project Analysis:
{json.dumps(analysis, indent=2)}

Project files generated:
{json.dumps(list(files.keys()), indent=2)}

The README must include:
1. Project title with a brief one-line description
2. Features section listing all implemented features
3. Project structure showing the file tree
4. Prerequisites section (what needs to be installed)
5. Installation and setup instructions
6. How to compile/build (for C and Java)
7. How to run the project with exact commands
8. Sample usage with expected output
9. How to run with Docker (using the included Dockerfile)
10. Project architecture explanation

Make it professional, clear, and beginner-friendly.
Use proper markdown formatting with headers, code blocks, and lists.
"""

    try:
        completion = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        readme_content = completion.choices[0].message.content.strip()
        logger.info("README generation complete")
        return readme_content
    except Exception as e:
        _handle_gemini_error(e)
