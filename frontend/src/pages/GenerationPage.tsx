import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { useStore, type StoreState } from '@/store/useStore';
import { generateAPI } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { Analysis, Plan } from '@/types';
import {
  BrainCircuit,
  ListChecks,
  FileCode2,
  CheckCircle2,
  ChevronRight,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

interface LocationState {
  requirements?: string;
  language?: string;
  projectName?: string;
}

export default function GenerationPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const state = (location.state as LocationState) || {};
  const requirements = state.requirements ?? '';
  const language = state.language ?? 'python';

  const {
    setAnalysis,
    setPlan,
    setGenerationStep,
    setGenerationProgress,
    setCurrentProject,
    generationStep,
  } = useStore();

  const [localAnalysis, setLocalAnalysis] = useState<Analysis | null>(null);
  const [localPlan, setLocalPlan] = useState<Plan | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [currentFileName, setCurrentFileName] = useState('Initializing...');
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasAnalyzed = useRef(false);

  // ── Step 1: Auto-analyze on mount ─────────────────────────────────────────
  useEffect(() => {
    if (!project_id || !requirements || hasAnalyzed.current) return;
    hasAnalyzed.current = true;

    const runAnalysis = async () => {
      setGenerationStep('analyzing');
      try {
        const res = await generateAPI.analyze(project_id, requirements, language);
        const analysis = res.data as Analysis;
        setLocalAnalysis(analysis);
        setAnalysis(analysis);
        toast.success('Gemini has structured your project specifications.', 'Analysis Complete');
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
          'Failed to analyze requirements';
        setError(msg);
        setGenerationStep('error');
        toast.error(msg, 'Analysis Failed');
      }
    };

    runAnalysis();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project_id, requirements, language]);

  // ── Step 2: Generate Plan ─────────────────────────────────────────────────
  const handleGeneratePlan = async () => {
    if (!localAnalysis || !project_id) return;
    setGenerationStep('planning');
    setLocalPlan(null);
    try {
      const res = await generateAPI.plan(project_id, localAnalysis);
      const plan = res.data as Plan;
      setLocalPlan(plan);
      setPlan(plan);
      toast.success('Implementation plan is ready.', 'Plan Generated');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to generate plan';
      setError(msg);
      setGenerationStep('error');
      toast.error(msg, 'Planning Failed');
    }
  };

  // ── Step 3: Generate Code ─────────────────────────────────────────────────
  const simulateProgress = () => {
    setProgress(0);
    const allFiles = localPlan?.tasks.flatMap((t) => t.files_to_create) ?? [];
    let fileIdx = 0;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const randInc = Math.random() * 10 + 5;
        const next = Math.min(prev + randInc, 90);
        fileIdx = Math.min(Math.floor((next / 100) * allFiles.length), allFiles.length - 1);
        if (allFiles[fileIdx]) setCurrentFileName(allFiles[fileIdx]);
        return next;
      });
    }, 2000);

    progressIntervalRef.current = interval;
    return interval;
  };

  const handleGenerateCode = async () => {
    if (!project_id || !localAnalysis || !localPlan) return;
    setGenerationStep('generating');
    setGenerationProgress(0);
    setError('');

    const interval = simulateProgress();

    try {
      const res = await generateAPI.code(project_id, localAnalysis, localPlan);
      clearInterval(interval);
      setProgress(100);
      setGenerationProgress(100);
      setCurrentFileName('Done!');

      setCurrentProject(res.data);
      setGenerationStep('done');
      toast.success('Project is ready!', 'Generation Complete');

      setTimeout(() => navigate(`/workspace/${project_id}`), 1500);
    } catch (err: unknown) {
      clearInterval(interval);
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Code generation failed';
      setError(msg);
      setGenerationStep('error');
      toast.error(msg, 'Generation Failed');
    }
  };

  const handleRetry = () => {
    setError('');
    hasAnalyzed.current = false;
    setGenerationStep('idle');
    setLocalAnalysis(null);
    setLocalPlan(null);
  };

  const isAnalysisDone = localAnalysis !== null;
  const isPlanDone = localPlan !== null;

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary">
      <Header />

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-12 flex flex-col">
        {/* Step indicators */}
        <div className="flex items-center justify-between mb-12">
          <StepIndicator
            icon={BrainCircuit}
            title="Analyzing"
            isActive={generationStep === 'analyzing' && !isAnalysisDone}
            isDone={isAnalysisDone}
          />
          <div className="flex-1 h-[1px] bg-border mx-4" />
          <StepIndicator
            icon={ListChecks}
            title="Planning"
            isActive={generationStep === 'planning' && !isPlanDone}
            isDone={isPlanDone}
          />
          <div className="flex-1 h-[1px] bg-border mx-4" />
          <StepIndicator
            icon={FileCode2}
            title="Generating"
            isActive={generationStep === 'generating'}
            isDone={generationStep === 'done'}
          />
        </div>

        {/* Error banner */}
        {error && (
          <div className="w-full p-4 mb-6 bg-accent-danger/10 border border-accent-danger/20 rounded-md flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-accent-danger shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-accent-danger text-sm">{error}</p>
              <Button variant="secondary" size="sm" className="mt-3 h-7 text-xs" onClick={handleRetry}>
                Retry
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col items-center justify-center">
          {/* Analyzing spinner */}
          {generationStep === 'analyzing' && !isAnalysisDone && (
            <div className="flex flex-col items-center gap-6">
              <div className="w-24 h-24 rounded-full border-4 border-bg-tertiary border-t-accent-primary animate-spin glow-purple" />
              <h2 className="font-display text-2xl font-medium animate-pulse">Analyzing your requirements...</h2>
            </div>
          )}

          {/* Analysis result card */}
          {isAnalysisDone && generationStep !== 'planning' && generationStep !== 'generating' && generationStep !== 'done' && (
            <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Card className="w-full overflow-hidden border-accent-primary/30 glow-purple">
                <div className="bg-bg-tertiary p-6 border-b border-border flex items-center justify-between">
                  <h2 className="font-display text-xl font-medium flex items-center gap-2">
                    <CheckCircle2 className="text-accent-success w-6 h-6" />
                    Analysis Complete
                  </h2>
                  <Badge variant="purple" className="text-sm px-3 py-1">
                    {localAnalysis.project_type}
                  </Badge>
                </div>
                <div className="p-8 flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm text-text-secondary uppercase tracking-wider font-semibold mb-3">Key Features</h3>
                    <div className="flex flex-wrap gap-2">
                      {localAnalysis.features.map((f, i) => (
                        <Badge key={i} variant="gray" className="text-sm px-3 py-1">{f}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-sm text-text-secondary uppercase tracking-wider font-semibold mb-3">Core Entities</h3>
                      <div className="flex flex-wrap gap-2">
                        {localAnalysis.entities.map((e, i) => (
                          <Badge key={i} variant="cyan" className="text-sm px-3 py-1">{e}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm text-text-secondary uppercase tracking-wider font-semibold mb-3">Tech Stack</h3>
                      <p className="text-text-primary text-sm">{localAnalysis.tech_stack}</p>
                    </div>
                  </div>
                  <div className="flex justify-end pt-4 border-t border-border mt-2">
                    <Button size="lg" onClick={handleGeneratePlan} className="gap-2">
                      Generate Plan <ChevronRight className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Planning spinner */}
          {generationStep === 'planning' && !isPlanDone && (
            <div className="flex flex-col items-center gap-6">
              <div className="w-24 h-24 rounded-full border-4 border-bg-tertiary border-t-accent-warning animate-spin shadow-[0_0_20px_rgba(255,184,0,0.3)]" />
              <h2 className="font-display text-2xl font-medium animate-pulse">Drafting implementation plan...</h2>
            </div>
          )}

          {/* Plan result */}
          {isPlanDone && generationStep === 'planning' && (
            <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-2xl font-medium">Implementation Plan</h2>
                <Button
                  onClick={handleGenerateCode}
                  className="gap-2 bg-accent-secondary text-[#0A0A0F] hover:bg-accent-secondary/90 glow-cyan"
                >
                  <FileCode2 className="w-5 h-5" />
                  Generate Code
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {localPlan.tasks.map((task: any, i: number) => (
                  <Card key={i} className="p-6">
                    <h3 className="text-lg font-medium text-text-primary mb-2">
                      Step {i + 1}: {task.name}
                    </h3>
                    <p className="text-text-secondary mb-4 text-sm">{task.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {task.files_to_create.map((f: any, j: number) => (
                        <span key={j} className="text-xs font-mono bg-bg-primary border border-border px-2 py-1 rounded text-text-primary">
                          {f}
                        </span>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Generating */}
          {generationStep === 'generating' && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-8">
              <div className="text-center">
                <h2 className="font-display text-3xl font-medium mb-3">Writing Code</h2>
                <p className="text-text-secondary">Generating full project structure and implementation...</p>
              </div>
              <div className="w-full bg-bg-tertiary rounded-full h-3 overflow-hidden border border-border">
                <div
                  className="h-full bg-gradient-to-r from-accent-primary to-accent-secondary rounded-full transition-all duration-700 glow-purple"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-text-secondary text-sm font-mono">{Math.round(progress)}%</p>
              <div className="w-full glass p-4 rounded-xl border border-border/50 text-center flex flex-col items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-accent-secondary" />
                <span className="font-mono text-sm text-text-secondary truncate w-full max-w-md">
                  {currentFileName}
                </span>
              </div>
            </div>
          )}

          {/* Done */}
          {generationStep === 'done' && (
            <div className="flex flex-col items-center gap-6 animate-in zoom-in-95 duration-500">
              <div className="w-24 h-24 rounded-full bg-accent-success/20 flex items-center justify-center glow-green">
                <CheckCircle2 className="w-12 h-12 text-accent-success" />
              </div>
              <h2 className="font-display text-3xl font-medium">Project Ready!</h2>
              <p className="text-text-secondary">Opening workspace...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StepIndicator({
  icon: Icon,
  title,
  isActive,
  isDone,
}: {
  icon: React.ElementType;
  title: string;
  isActive: boolean;
  isDone: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={cn(
          'w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500',
          isActive
            ? 'bg-accent-primary text-white glow-purple scale-110'
            : isDone
            ? 'bg-accent-success/20 text-accent-success'
            : 'bg-bg-tertiary text-text-secondary border border-border'
        )}
      >
        {isDone ? <CheckCircle2 className="w-6 h-6" /> : <Icon className="w-6 h-6" />}
      </div>
      <span className={cn('text-sm font-medium transition-colors', isActive || isDone ? 'text-text-primary' : 'text-text-secondary')}>
        {title}
      </span>
    </div>
  );
}
