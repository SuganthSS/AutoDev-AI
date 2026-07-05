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

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const setToken = useStore((state: StoreState) => state.setToken);
  const setUser = useStore((state: StoreState) => state.setUser);
  const toast = useToast();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      toast.error('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      toast.error('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      toast.error('Password must be at least 8 characters');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const res = await authAPI.register(email, password);
      const token = res.data.access_token;
      const user = { id: '', email, created_at: new Date().toISOString() };

      localStorage.setItem('autodev_token', token);
      localStorage.setItem('autodev_user', JSON.stringify(user));

      setToken(token);
      setUser(user);
      toast.success('Welcome to AutoDev AI!', 'Account Created');
      navigate('/dashboard');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Registration failed. Please try again.';
      setError(message);
      toast.error(message, 'Registration Failed');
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
          <h1 className="font-display text-2xl font-semibold mb-2">Start building</h1>
          <p className="text-sm text-text-secondary">Create your AutoDev AI account</p>
        </div>

        {error && (
          <div className="w-full p-3 mb-4 bg-accent-danger/10 border border-accent-danger/20 rounded-md text-sm text-accent-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="w-full flex flex-col gap-4">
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
          <Input
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            disabled={isLoading}
          />
          <Button type="submit" className="w-full mt-4" isLoading={isLoading}>
            Create Account
          </Button>
        </form>

        <p className="mt-8 text-sm text-text-secondary text-center w-full">
          Already have an account?{' '}
          <Link to="/login" className="text-accent-primary hover:text-accent-secondary transition-colors">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
