import axios from 'axios';
import { useStore } from '../store/useStore';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: BASE_URL });

// ── Request interceptor: attach JWT ───────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token =
    useStore.getState().token || localStorage.getItem('autodev_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 ─────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('autodev_token');
      localStorage.removeItem('autodev_user');
      useStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (email: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>(
      '/api/auth/register',
      { email, password }
    ),
  login: (email: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>(
      '/api/auth/login',
      { email, password }
    ),
};

// ── Projects ──────────────────────────────────────────────────────────────────
export const projectsAPI = {
  create: (data: {
    name: string;
    description?: string;
    language: string;
    requirements: string;
  }) => api.post('/api/projects/', data),
  list: () => api.get('/api/projects/'),
  get: (id: string) => api.get(`/api/projects/${id}`),
  delete: (id: string) => api.delete(`/api/projects/${id}`),
};

// ── Generate ──────────────────────────────────────────────────────────────────
export const generateAPI = {
  analyze: (project_id: string, requirements: string, language: string) =>
    api.post('/api/generate/analyze', { project_id, requirements, language }),
  plan: (project_id: string, analysis: object) =>
    api.post('/api/generate/plan', { project_id, analysis }),
  code: (project_id: string, analysis: object, plan: object) =>
    api.post('/api/generate/code', { project_id, analysis, plan }),
  modify: (project_id: string, instruction: string) =>
    api.post('/api/generate/modify', { project_id, instruction }),
};

// ── Files ─────────────────────────────────────────────────────────────────────
export const filesAPI = {
  tree: (project_id: string) => api.get(`/api/files/${project_id}/tree`),
  getFile: (project_id: string, path: string) =>
    api.get(`/api/files/${project_id}/file`, { params: { path } }),
  updateFile: (project_id: string, path: string, content: string) =>
    api.put(
      `/api/files/${project_id}/file`,
      { content },
      { params: { path } }
    ),
  download: (project_id: string) =>
    api.get(`/api/files/${project_id}/download`, { responseType: 'blob' }),
};

// ── Preview ───────────────────────────────────────────────────────────────────
export const previewAPI = {
  start: (project_id: string) =>
    api.post<{ running: boolean; port: number; url: string }>(
      `/api/preview/${project_id}/start`
    ),
  stop: (project_id: string) => api.post(`/api/preview/${project_id}/stop`),
  status: (project_id: string) =>
    api.get<{ running: boolean; port: number | null }>(
      `/api/preview/${project_id}/status`
    ),
};

// ── WebSocket factory ─────────────────────────────────────────────────────────
export const createWebSocket = (project_id: string): WebSocket => {
  const wsBase = BASE_URL.replace(/^http/, 'ws');
  return new WebSocket(`${wsBase}/api/preview/ws/${project_id}/logs`);
};

// Legacy named exports kept for backward compat with old components
export const authApi = {
  login: ({ email, password }: { email: string; password: string }) =>
    authAPI.login(email, password),
  register: ({ email, password }: { email: string; password: string }) =>
    authAPI.register(email, password),
};
export const projectsApi = {
  list: () => projectsAPI.list(),
  get: (id: string) => projectsAPI.get(id),
  create: (data: Parameters<typeof projectsAPI.create>[0]) =>
    projectsAPI.create(data),
  delete: (id: string) => projectsAPI.delete(id),
};
export const generateApi = {
  analyze: (payload: {
    project_id?: string;
    requirements: string;
    language: string;
  }) =>
    generateAPI.analyze(
      payload.project_id ?? '',
      payload.requirements,
      payload.language
    ),
  plan: (analysis: object) => generateAPI.plan('', analysis),
  code: (payload: {
    project_id: string;
    analysis?: object;
    plan: object;
  }) => generateAPI.code(payload.project_id, payload.analysis ?? {}, payload.plan),
  modify: (payload: { project_id: string; instruction: string }) =>
    generateAPI.modify(payload.project_id, payload.instruction),
};
export const previewApi = {
  start: (id: string) => previewAPI.start(id),
  stop: (id: string) => previewAPI.stop(id),
  status: (id: string) => previewAPI.status(id),
};
export const filesApi = {
  tree: (id: string) => filesAPI.tree(id),
  getFile: (id: string, path: string) => filesAPI.getFile(id, path),
  updateFile: (id: string, path: string, content: string) => filesAPI.updateFile(id, path, content),
  download: (id: string) => filesAPI.download(id),
};

export default api;
