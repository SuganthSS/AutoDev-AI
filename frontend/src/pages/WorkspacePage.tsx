import { useEffect, useCallback, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { FileExplorer } from '@/components/workspace/FileExplorer';
import { CodeEditor } from '@/components/workspace/CodeEditor';
import { ChatPanel } from '@/components/workspace/ChatPanel';
import { PreviewPanel } from '@/components/workspace/PreviewPanel';
import { BuildConsole } from '@/components/workspace/BuildConsole';
import { useStore, type StoreState } from '@/store/useStore';
import { projectsAPI, filesAPI } from '@/lib/api';
import { FileTreeNode } from '@/types';

export default function WorkspacePage() {
  const { project_id } = useParams<{ project_id: string }>();
  const navigate = useNavigate();

  const setCurrentProject = useStore((state: StoreState) => state.setCurrentProject);
  const setSelectedFile = useStore((state: StoreState) => state.setSelectedFile);
  const activePanel = useStore((state: StoreState) => state.activePanel);

  const [isLoading, setIsLoading] = useState(true);
  const hasFetched = useRef(false);

  // Flatten the tree to pick the first file
  const getFirstFile = (tree: FileTreeNode[]): string | null => {
    for (const node of tree) {
      if (node.type === 'file') return node.path;
      if (node.children) {
        const found = getFirstFile(node.children);
        if (found) return found;
      }
    }
    return null;
  };

  const fetchWorkspace = useCallback(async () => {
    if (!project_id) return;
    try {
      // Fetch project + files
      const res = await projectsAPI.get(project_id);
      setCurrentProject(res.data);

      // Fetch file tree and pre-select the first file
      try {
        const treeRes = await filesAPI.tree(project_id);
        const tree: FileTreeNode[] = treeRes.data?.tree ?? [];
        const firstFile = getFirstFile(tree);
        if (firstFile) setSelectedFile(firstFile);
      } catch {
        // Tree fetch is non-critical; fall back silently
      }
    } catch {
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [project_id, setCurrentProject, setSelectedFile, navigate]);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    fetchWorkspace();

    return () => {
      setCurrentProject(null);
    };
  }, [fetchWorkspace, setCurrentProject]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-bg-primary flex flex-col">
        <Header isWorkspace />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-accent-primary border-t-transparent rounded-full animate-spin glow-purple" />
            <p className="text-text-secondary text-sm font-mono">Loading workspace...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-bg-primary flex flex-col overflow-hidden">
      <Header isWorkspace />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 flex overflow-hidden relative">
            <FileExplorer />
            <CodeEditor />
            {activePanel === 'chat' && <ChatPanel />}
            {activePanel === 'preview' && <PreviewPanel />}
          </div>

          <BuildConsole />
        </div>
      </div>
    </div>
  );
}
