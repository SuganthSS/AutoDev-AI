export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  language: string;
  status: 'analyzing' | 'planning' | 'generating' | 'ready' | 'error';
  created_at: string;
}

export interface ProjectDetail extends Project {
  files: Record<string, string>;
  docker_container_id?: string;
  docker_port?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Analysis {
  project_type: string;
  features: string[];
  entities: string[];
  tech_stack: string;
  assumptions: string[];
  language: string;
}

export interface Task {
  name: string;
  description: string;
  files_to_create: string[];
}

export interface Plan {
  tasks: Task[];
}

export interface PreviewStatus {
  running: boolean;
  port: number | null;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileTreeNode[];
}
