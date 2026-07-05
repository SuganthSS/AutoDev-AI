import { useEffect, useRef } from 'react';
import { useStore, type StoreState } from '@/store/useStore';
import { X, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

function classifyLog(log: string): 'error' | 'warning' | 'success' | 'info' {
  const lower = log.toLowerCase();
  if (lower.includes('error') || lower.includes('ERROR')) return 'error';
  if (lower.includes('warn') || lower.includes('WARNING')) return 'warning';
  if (
    lower.includes('successfully') ||
    lower.includes('done') ||
    lower.includes('ready') ||
    lower.startsWith('READY:')
  )
    return 'success';
  return 'info';
}

export function BuildConsole() {
  const isOpen = useStore((state: StoreState) => state.isBuildConsoleOpen);
  const toggleOpen = useStore((state: StoreState) => state.toggleBuildConsole);
  const buildLogs = useStore((state: StoreState) => state.buildLogs);
  const clearLogs = useStore((state: StoreState) => state.clearBuildLogs);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new log
  useEffect(() => {
    if (isOpen && buildLogs.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [buildLogs, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="h-[200px] bg-[#0A0A0F] border-t border-border flex flex-col shrink-0 z-10">
      {/* Toolbar */}
      <div className="h-8 bg-bg-secondary border-b border-border flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-widest text-text-secondary uppercase">
            Build Console
          </span>
          {buildLogs.length > 0 && (
            <span className="text-[9px] text-text-secondary/50 font-mono">
              {buildLogs.length} line{buildLogs.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={clearLogs}
            className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
            title="Clear logs"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <button
            onClick={toggleOpen}
            className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
            title="Close console"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Log lines */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
        {buildLogs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-text-secondary/40">
            No build logs yet
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {buildLogs.map((log: string, i: number) => {
              const kind = classifyLog(log);
              return (
                <div
                  key={i}
                  className={cn(
                    'break-all whitespace-pre-wrap leading-relaxed',
                    kind === 'error' && 'text-[#FF4560]',
                    kind === 'warning' && 'text-[#FFB800]',
                    kind === 'success' && 'text-[#00FF9C]',
                    kind === 'info' && 'text-[#6E6E8A] hover:text-text-primary transition-colors'
                  )}
                >
                  {log}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
    </div>
  );
}
