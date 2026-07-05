import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, ProjectDetail, Analysis, Plan, ChatMessage, PreviewStatus } from '../types';

export interface StoreState {
  // Auth
  user: User | null;
  token: string | null;

  // Project
  currentProject: ProjectDetail | null;
  analysis: Analysis | null;
  plan: Plan | null;

  // Generation
  generationStep: 'idle' | 'analyzing' | 'planning' | 'generating' | 'done' | 'error';
  generationProgress: number;

  // Workspace
  selectedFile: string | null;
  chatMessages: ChatMessage[];
  previewStatus: PreviewStatus;
  buildLogs: string[];
  activePanel: 'chat' | 'preview';
  isBuildConsoleOpen: boolean;
  modifiedFiles: Set<string>;

  // ── Actions ────────────────────────────────────────────────────────────────
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;

  setCurrentProject: (project: ProjectDetail | null) => void;
  updateFile: (path: string, content: string) => void;
  addFiles: (files: Record<string, string>) => void;

  setAnalysis: (analysis: Analysis | null) => void;
  setPlan: (plan: Plan | null) => void;
  setGenerationStep: (step: StoreState['generationStep']) => void;
  setGenerationProgress: (progress: number) => void;

  setSelectedFile: (file: string | null) => void;
  addChatMessage: (msg: ChatMessage) => void;
  setChatMessages: (msgs: ChatMessage[]) => void;
  setPreviewStatus: (status: PreviewStatus) => void;
  addBuildLog: (log: string) => void;
  clearBuildLogs: () => void;
  setActivePanel: (panel: 'chat' | 'preview') => void;
  toggleBuildConsole: () => void;
  markFileModified: (path: string) => void;
  clearModifiedFiles: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      // ── Initial state ──────────────────────────────────────────────────────
      user: null,
      token: null,
      currentProject: null,
      analysis: null,
      plan: null,
      generationStep: 'idle',
      generationProgress: 0,
      selectedFile: null,
      chatMessages: [],
      previewStatus: { running: false, port: null },
      buildLogs: [],
      activePanel: 'chat',
      isBuildConsoleOpen: false,
      modifiedFiles: new Set<string>(),

      // ── Auth ───────────────────────────────────────────────────────────────
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      logout: () => {
        localStorage.removeItem('autodev_token');
        localStorage.removeItem('autodev_user');
        set({
          user: null,
          token: null,
          currentProject: null,
          analysis: null,
          plan: null,
          selectedFile: null,
          chatMessages: [],
          buildLogs: [],
          previewStatus: { running: false, port: null },
          generationStep: 'idle',
          generationProgress: 0,
          modifiedFiles: new Set(),
        });
      },

      // ── Project ────────────────────────────────────────────────────────────
      setCurrentProject: (currentProject) =>
        set({ currentProject, chatMessages: [], buildLogs: [], selectedFile: null }),

      updateFile: (path, content) =>
        set((state) => ({
          currentProject: state.currentProject
            ? {
                ...state.currentProject,
                files: { ...state.currentProject.files, [path]: content },
              }
            : null,
        })),

      addFiles: (files) =>
        set((state) => ({
          currentProject: state.currentProject
            ? {
                ...state.currentProject,
                files: { ...state.currentProject.files, ...files },
              }
            : null,
        })),

      // ── Generation ─────────────────────────────────────────────────────────
      setAnalysis: (analysis) => set({ analysis }),
      setPlan: (plan) => set({ plan }),
      setGenerationStep: (generationStep) => set({ generationStep }),
      setGenerationProgress: (generationProgress) => set({ generationProgress }),

      // ── Workspace ──────────────────────────────────────────────────────────
      setSelectedFile: (selectedFile) => set({ selectedFile }),
      addChatMessage: (msg) =>
        set((state) => ({ chatMessages: [...state.chatMessages, msg] })),
      setChatMessages: (chatMessages) => set({ chatMessages }),
      setPreviewStatus: (previewStatus) => set({ previewStatus }),
      addBuildLog: (log) =>
        set((state) => ({ buildLogs: [...state.buildLogs, log] })),
      clearBuildLogs: () => set({ buildLogs: [] }),
      setActivePanel: (activePanel) => set({ activePanel }),
      toggleBuildConsole: () =>
        set((state) => ({ isBuildConsoleOpen: !state.isBuildConsoleOpen })),
      markFileModified: (path) =>
        set((state) => ({
          modifiedFiles: new Set(state.modifiedFiles).add(path),
        })),
      clearModifiedFiles: () => set({ modifiedFiles: new Set() }),
    }),
    {
      name: 'autodev-storage',
      // Only persist auth — everything else is fetched fresh on mount
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);
