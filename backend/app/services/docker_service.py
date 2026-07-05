import docker
import socket
import asyncio

_client = None

def get_docker_client():
    global _client
    if _client is None:
        try:
            _client = docker.from_env()
        except docker.errors.DockerException:
            raise RuntimeError("Docker is not running. Please start Docker Desktop.")
    return _client

def find_free_port():
    for port in range(8100, 8901):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(('localhost', port)) != 0:
                return port
    raise Exception("No free ports available between 8100 and 8900")

async def build_and_run(project_id: str, project_folder: str) -> tuple[str, int]:
    client = get_docker_client()
    port = find_free_port()
    tag = f"autodev-{project_id}"
    
    # Run build in a thread pool to avoid blocking
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, lambda: client.images.build(path=project_folder, tag=tag))
    
    container = await loop.run_in_executor(None, lambda: client.containers.run(
        image=tag,
        detach=True,
        ports={'8000/tcp': port} # Assuming app exposes 8000
    ))
    
    return container.id, port

async def stop_container(container_id: str):
    client = get_docker_client()
    loop = asyncio.get_event_loop()
    try:
        container = await loop.run_in_executor(None, client.containers.get, container_id)
        await loop.run_in_executor(None, container.stop)
        await loop.run_in_executor(None, container.remove)
    except docker.errors.NotFound:
        pass

async def stream_build_logs(project_id: str, project_folder: str):
    client = get_docker_client()
    tag = f"autodev-{project_id}"
    loop = asyncio.get_event_loop()
    
    def generator():
        try:
            for line in client.api.build(path=project_folder, tag=tag, decode=True):
                if 'stream' in line:
                    yield line['stream']
        except Exception as e:
            yield f"Error building image: {str(e)}\n"

    for line in await loop.run_in_executor(None, lambda: list(generator())):
        yield line

def get_container_status(container_id: str) -> bool:
    client = get_docker_client()
    try:
        container = client.containers.get(container_id)
        return container.status == "running"
    except docker.errors.NotFound:
        return False
