import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DotGrid } from '@/components/shared/DotGrid';
import { Logo } from '@/components/shared/Logo';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { authAPI } from '@/lib/api';
import { useStore, type StoreState } from '@/store/useStore';
import { useToast } from '@/components/ui/ToastProvider';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const setToken = useStore((state: StoreState) => state.setToken);
  const setUser = useStore((state: StoreState) => state.setUser);
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const res = await authAPI.login(email, password);
      const token = res.data.access_token;
      const user = { id: '', email, created_at: new Date().toISOString() };

      localStorage.setItem('autodev_token', token);
      localStorage.setItem('autodev_user', JSON.stringify(user));

      setToken(token);
      setUser(user);
      toast.success('Logged in successfully', 'Welcome back');
      navigate('/dashboard');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Invalid email or password';
      setError(message);
      toast.error(message, 'Login Failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4">
      <DotGrid />
      <Card className="w-full max-w-[400px] relative z-10 p-8 flex flex-col items-center">
        <Logo size="lg" className="mb-6" />
        <div className="text-center mb-8 w-full">
          <h1 className="font-display text-2xl font-semibold mb-2">Welcome back</h1>
          <p className="text-sm text-text-secondary">Sign in to continue building</p>
        </div>

        {error && (
          <div className="w-full p-3 mb-4 bg-accent-danger/10 border border-accent-danger/20 rounded-md text-sm text-accent-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="w-full flex flex-col gap-5">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEmail(e.target.value)}
            placeholder="developer@example.com"
            disabled={isLoading}
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={isLoading}
          />
          <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
            Sign in
          </Button>
        </form>

        <p className="mt-8 text-sm text-text-secondary text-center w-full">
          Don't have an account?{' '}
          <Link to="/register" className="text-accent-primary hover:text-accent-secondary transition-colors">
            Register
          </Link>
        </p>
      </Card>
    </div>
  );
}
