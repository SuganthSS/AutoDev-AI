import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DotGrid } from '@/components/shared/DotGrid';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LanguageBadge } from '@/components/shared/LanguageBadge';
import { projectsAPI } from '@/lib/api';
import { Project } from '@/types';
import { useStore, type StoreState } from '@/store/useStore';
import { useToast } from '@/components/ui/ToastProvider';
import { Plus, Trash2 } from 'lucide-react';

export default function DashboardPage() {
  const user = useStore((state: StoreState) => state.user);
  const token = useStore((state: StoreState) => state.token);
  const setToken = useStore((state: StoreState) => state.setToken);
  const setUser = useStore((state: StoreState) => state.setUser);
  const toast = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  // Restore from localStorage on hard refresh
  useEffect(() => {
    if (!token) {
      const ls = localStorage.getItem('autodev_token');
      if (ls) setToken(ls);
    }
    if (!user) {
      const userStr = localStorage.getItem('autodev_user');
      if (userStr) {
        try { setUser(JSON.parse(userStr)); } catch { /* ignore */ }
      }
    }
  }, [token, user, setToken, setUser]);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await projectsAPI.list();
      setProjects(res.data);
    } catch {
      // 401 handled by interceptor
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await projectsAPI.delete(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      toast.success('Project deleted successfully', 'Project Deleted');
    } catch {
      toast.error('Failed to delete project');
    } finally {
      setDeletingId(null);
    }
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-auto">
      <DotGrid />
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-12 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div>
            <h1 className="font-display text-4xl font-semibold mb-2">
              {getGreeting()},{' '}
              <span className="text-accent-primary">
                {user?.email?.split('@')[0] ?? 'developer'}
              </span>
            </h1>
            <p className="text-text-secondary">Ready to build something extraordinary today?</p>
          </div>
          <Link to="/new">
            <Button size="lg" className="w-full md:w-auto gap-2">
              <Plus className="w-5 h-5" />
              New Project
            </Button>
          </Link>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-xl font-medium">Your Projects</h2>
          <span className="text-sm text-text-secondary">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-48 animate-pulse bg-bg-tertiary/50 border-transparent" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 border border-dashed border-border rounded-xl glass text-center">
            <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-text-secondary" />
            </div>
            <h3 className="text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-text-secondary mb-6">
              Create your first project to get started with AutoDev AI.
            </p>
            <Link to="/new">
              <Button>Create your first project</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Card
                key={project.id}
                interactive
                className="group relative h-52 flex flex-col overflow-hidden"
                onClick={() => navigate(`/workspace/${project.id}`)}
              >
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <LanguageBadge language={project.language} />
                    <StatusBadge status={project.status} />
                  </div>
                  <h3 className="font-display text-lg font-semibold truncate mb-1">{project.name}</h3>
                  <p className="text-sm text-text-secondary line-clamp-2 leading-relaxed flex-1">
                    {project.description || 'No description provided.'}
                  </p>
                  <p className="text-[10px] text-text-secondary/50 mt-3">
                    Created {new Date(project.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="absolute inset-0 bg-bg-primary/95 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                  <Button
                    variant="secondary"
                    onClick={(e) => { e.stopPropagation(); navigate(`/workspace/${project.id}`); }}
                  >
                    Open Workspace
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    isLoading={deletingId === project.id}
                    onClick={(e) => handleDelete(e, project.id)}
                    className="h-9 w-9 p-0"
                  >
                    {deletingId !== project.id && <Trash2 className="w-4 h-4" />}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
