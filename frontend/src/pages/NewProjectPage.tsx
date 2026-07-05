import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DotGrid } from '@/components/shared/DotGrid';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { projectsAPI } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { Zap } from 'lucide-react';

interface FormErrors {
  name?: string;
  requirements?: string;
}

export default function NewProjectPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [language, setLanguage] = useState<'c' | 'java' | 'python'>('python');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState('');

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!name.trim()) newErrors.name = 'Project name is required';
    if (!requirements.trim()) {
      newErrors.requirements = 'Requirements are required';
    } else if (requirements.trim().length < 20) {
      newErrors.requirements = 'Please describe your project in at least 20 characters';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error(Object.values(newErrors)[0] ?? 'Invalid details', 'Validation Error');
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleAnalyze = async () => {
    if (!validate()) return;

    setIsLoading(true);
    setApiError('');
    try {
      const res = await projectsAPI.create({ name, description, language, requirements });
      const projectId: string = res.data.id;

      toast.success('Analyzing requirements with Gemini...', 'Project Initialized');
      navigate(`/generate/${projectId}`, {
        state: { requirements, language, projectName: name },
      });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to create project. Please try again.';
      setApiError(message);
      toast.error(message, 'Initialization Failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-auto">
      <DotGrid />
      <Header />

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 relative z-10 flex flex-col">
        {apiError && (
          <div className="w-full p-4 mb-6 bg-accent-danger/10 border border-accent-danger/20 rounded-md text-sm text-accent-danger">
            {apiError}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8 flex-1">
          {/* Requirements area */}
          <div className="w-full lg:w-[60%] flex flex-col">
            <h1 className="font-display text-3xl font-semibold mb-2">Describe your project</h1>
            <p className="text-text-secondary mb-6 text-sm">
              The more detail you provide, the better the generated code will be.
            </p>
            <div className="relative flex-1 min-h-[300px]">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-primary/10 to-transparent rounded-xl blur-xl -z-10 opacity-50" />
              <textarea
                value={requirements}
                onChange={(e) => {
                  setRequirements(e.target.value);
                  if (errors.requirements) setErrors((p) => ({ ...p, requirements: undefined }));
                }}
                placeholder="Describe what you want to build... e.g. A student grade management system where teachers can add students, enter marks, calculate averages and generate reports"
                className={cn(
                  'w-full h-full bg-bg-secondary/80 backdrop-blur-md border rounded-xl p-6 text-text-primary placeholder:text-text-secondary/40 focus:outline-none resize-none transition-all text-lg leading-relaxed',
                  errors.requirements
                    ? 'border-accent-danger focus:border-accent-danger'
                    : 'border-border focus:border-accent-primary'
                )}
              />
              <div className="absolute bottom-4 right-4">
                <span className={cn('text-xs', requirements.length < 20 ? 'text-accent-danger' : 'text-text-secondary')}>
                  {requirements.length} chars{requirements.length < 20 ? ` (${20 - requirements.length} more needed)` : ''}
                </span>
              </div>
            </div>
            {errors.requirements && (
              <p className="mt-2 text-xs text-accent-danger">{errors.requirements}</p>
            )}
          </div>

          {/* Settings panel */}
          <div className="w-full lg:w-[40%] flex flex-col gap-6">
            <Card className="p-6">
              <h2 className="font-display text-xl font-medium mb-4">Project Settings</h2>
              <div className="flex flex-col gap-5">
                <Input
                  label="Project Name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="e.g. Student Manager"
                  error={errors.name}
                />

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-text-secondary">Language</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['c', 'java', 'python'] as const).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setLanguage(lang)}
                        type="button"
                        className={cn(
                          'flex flex-col items-center justify-center p-4 rounded-lg border bg-bg-tertiary transition-all',
                          language === lang
                            ? lang === 'c'
                              ? 'border-accent-warning bg-accent-warning/10'
                              : lang === 'java'
                              ? 'border-accent-danger bg-accent-danger/10'
                              : 'border-accent-secondary bg-accent-secondary/10'
                            : 'border-border hover:bg-white/5'
                        )}
                      >
                        <span
                          className={cn(
                            'font-mono font-bold text-lg mb-1',
                            lang === 'c' ? 'text-accent-warning' : lang === 'java' ? 'text-accent-danger' : 'text-accent-secondary'
                          )}
                        >
                          {lang === 'c' ? 'C' : lang === 'java' ? 'J' : 'Py'}
                        </span>
                        <span className="text-xs text-text-secondary capitalize">{lang}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  label="Description (Optional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description..."
                />
              </div>
            </Card>
          </div>
        </div>

        <div className="mt-8">
          <Button
            size="lg"
            className="w-full text-lg h-14 gap-2 shadow-[0_0_20px_rgba(108,99,255,0.3)] hover:shadow-[0_0_30px_rgba(108,99,255,0.5)]"
            onClick={handleAnalyze}
            isLoading={isLoading}
            disabled={isLoading}
          >
            <Zap className="w-5 h-5" fill="currentColor" />
            Analyze Requirements
          </Button>
        </div>
      </main>
    </div>
  );
}
