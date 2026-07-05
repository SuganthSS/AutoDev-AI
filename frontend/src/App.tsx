import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { ToastProvider } from '@/components/ui/ToastProvider';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import NewProjectPage from './pages/NewProjectPage';
import GenerationPage from './pages/GenerationPage';
import WorkspacePage from './pages/WorkspacePage';
import { useStore } from './store/useStore';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useStore((state) => state.token);
  const lsToken = localStorage.getItem('autodev_token');
  if (!token && !lsToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RootRedirect() {
  const token = useStore((state) => state.token);
  const lsToken = localStorage.getItem('autodev_token');
  return <Navigate to={token || lsToken ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  const setToken = useStore((state) => state.setToken);
  const setUser = useStore((state) => state.setUser);

  // Restore auth from localStorage on hard refresh
  useEffect(() => {
    const token = localStorage.getItem('autodev_token');
    const userStr = localStorage.getItem('autodev_user');
    if (token) setToken(token);
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch {
        // ignore malformed JSON
      }
    }
  }, [setToken, setUser]);

  return (
    <ToastProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/new"
              element={
                <ProtectedRoute>
                  <NewProjectPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/new-project"
              element={
                <ProtectedRoute>
                  <NewProjectPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/generate/:project_id"
              element={
                <ProtectedRoute>
                  <GenerationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/generate"
              element={
                <ProtectedRoute>
                  <GenerationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/workspace/:project_id"
              element={
                <ProtectedRoute>
                  <WorkspacePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </ToastProvider>
  );
}
