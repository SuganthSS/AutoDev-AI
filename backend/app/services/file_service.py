import os
import shutil
import logging
import zipfile
from io import BytesIO

logger = logging.getLogger(__name__)

BASE_PATH = "/tmp/codesmith"


def write_project_to_disk(project_id: str, files: dict) -> str:
    """Write all project files from the dict to disk under /tmp/codesmith/{project_id}/."""
    folder = os.path.join(BASE_PATH, str(project_id))
    os.makedirs(folder, exist_ok=True)

    for filepath, content in files.items():
        full_path = os.path.join(folder, filepath)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        try:
            with open(full_path, "w", encoding="utf-8") as f:
                f.write(content if isinstance(content, str) else str(content))
            logger.info("Written file: %s", full_path)
        except (UnicodeEncodeError, OSError) as e:
            logger.error("Failed to write %s: %s", full_path, e)

    logger.info("Project %s written to disk at %s (%d files)", project_id, folder, len(files))
    return folder


def create_zip_in_memory(files: dict, project_name: str) -> BytesIO:
    """Create a ZIP archive in memory with all project files nested under project_name/."""
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for filepath, content in files.items():
            arcname = f"{project_name}/{filepath}"
            data = content.encode("utf-8") if isinstance(content, str) else str(content).encode("utf-8")
            zf.writestr(arcname, data)
    zip_buffer.seek(0)
    logger.info("Created ZIP for project '%s' with %d files", project_name, len(files))
    return zip_buffer


def cleanup_project_folder(project_id: str) -> None:
    """Remove the on-disk project folder for the given project_id."""
    folder = os.path.join(BASE_PATH, str(project_id))
    shutil.rmtree(folder, ignore_errors=True)
    logger.info("Cleaned up project folder: %s", folder)


def build_file_tree(files: dict) -> list:
    """
    Convert a flat {path: content} dict into a nested folder/file tree structure.
    Returns a list of dicts sorted folders-first then alphabetically.
    """
    root: dict = {}

    for filepath in files.keys():
        parts = filepath.replace("\\", "/").split("/")
        node = root
        for part in parts:
            if part not in node:
                node[part] = {}
            node = node[part]

    def _build(tree: dict, prefix: str) -> list:
        items = []
        for name, subtree in tree.items():
            path = f"{prefix}/{name}" if prefix else name
            if subtree:
                children = _build(subtree, path)
                items.append({
                    "name": name,
                    "path": path,
                    "type": "folder",
                    "children": children,
                })
            else:
                items.append({
                    "name": name,
                    "path": path,
                    "type": "file",
                })
        # Sort: folders first, then files, each group alphabetically
        items.sort(key=lambda x: (0 if x["type"] == "folder" else 1, x["name"].lower()))
        return items

    return _build(root, "")
