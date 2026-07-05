import { useEffect, useRef, useState } from 'react';
import { useStore, type StoreState } from '@/store/useStore';
import { previewAPI, createWebSocket } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Play, Square, ExternalLink, RefreshCw } from 'lucide-react';

export function PreviewPanel() {
  const currentProject = useStore((state: StoreState) => state.currentProject);
  const previewStatus = useStore((state: StoreState) => state.previewStatus);
  const setPreviewStatus = useStore((state: StoreState) => state.setPreviewStatus);
  const addBuildLog = useStore((state: StoreState) => state.addBuildLog);
  const clearBuildLogs = useStore((state: StoreState) => state.clearBuildLogs);
  const toggleBuildConsole = useStore((state: StoreState) => state.toggleBuildConsole);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);

  // Check status on mount to restore if container already running
  useEffect(() => {
    if (!currentProject) return;
    previewAPI.status(currentProject.id)
      .then((res) => {
        if (res.data.running) {
          setPreviewStatus({ running: true, port: res.data.port });
        }
      })
      .catch(() => { /* no-op */ });
  }, [currentProject, setPreviewStatus]);

  const closeWs = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const handleStart = async () => {
    if (!currentProject) return;
    setIsLoading(true);
    setError(null);
    clearBuildLogs();

    // Open build console
    const store = useStore.getState();
    if (!store.isBuildConsoleOpen) toggleBuildConsole();

    try {
      // Open WebSocket first to capture all logs
      const ws = createWebSocket(currentProject.id);
      wsRef.current = ws;

      ws.onmessage = (event: MessageEvent<string>) => {
        const msg = event.data;
        if (msg.startsWith('READY:')) {
          const port = parseInt(msg.split(':')[1], 10);
          setPreviewStatus({ running: true, port });
          setIframeKey((k) => k + 1);
          setIsLoading(false);
        } else {
          addBuildLog(msg);
        }
      };

      ws.onerror = () => {
        addBuildLog('[WebSocket error — falling back to REST]');
      };

      ws.onclose = () => { wsRef.current = null; };

      // Also call REST start so the container actually starts
      const res = await previewAPI.start(currentProject.id);
      setPreviewStatus({ running: true, port: res.data.port });
      setIframeKey((k) => k + 1);
      setIsLoading(false);
    } catch (err: unknown) {
      closeWs();
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        (err as Error)?.message ||
        'Failed to start preview';
      setError(detail);
      setIsLoading(false);
    }
  };

  const handleStop = async () => {
    if (!currentProject) return;
    setIsLoading(true);
    closeWs();
    try {
      await previewAPI.stop(currentProject.id);
      setPreviewStatus({ running: false, port: null });
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to stop preview';
      setError(detail);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => setIframeKey((k) => k + 1);

  // Cleanup WS on unmount
  useEffect(() => () => { closeWs(); }, []);

  return (
    <div className="w-80 h-full bg-bg-secondary border-l border-border flex flex-col shrink-0">
      {/* Header */}
      <div className="h-10 border-b border-border flex items-center justify-between px-4 shrink-0 bg-bg-tertiary">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-widest text-text-secondary uppercase">
            Live Preview
          </span>
          <div
            className={`w-2 h-2 rounded-full transition-colors ${
              previewStatus.running
                ? 'bg-accent-success glow-green'
                : 'bg-text-secondary/30'
            }`}
          />
        </div>
        <div className="flex items-center gap-1">
          {previewStatus.running ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStop}
              disabled={isLoading}
              className="h-6 px-2 text-accent-danger hover:bg-accent-danger/10"
            >
              <Square className="w-3 h-3 mr-1 fill-current" />
              Stop
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStart}
              disabled={isLoading}
              className="h-6 px-2 text-accent-success hover:bg-accent-success/10"
            >
              <Play className="w-3 h-3 mr-1 fill-current" />
              {isLoading ? 'Starting...' : 'Start'}
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 relative flex flex-col bg-white overflow-hidden">
        {!previewStatus.running ? (
          <div className="absolute inset-0 bg-bg-primary flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-bg-tertiary border border-border flex items-center justify-center text-text-secondary">
              {isLoading ? (
                <div className="w-6 h-6 border-2 border-accent-success border-t-transparent rounded-full animate-spin" />
              ) : (
                <Play className="w-6 h-6 ml-1" />
              )}
            </div>
            <div>
              <p className="text-text-primary font-medium">
                {isLoading ? 'Building container...' : 'Preview not running'}
              </p>
              <p className="text-sm text-text-secondary mt-1">
                {isLoading
                  ? 'This may take a minute. Check the build console below.'
                  : 'Start the preview to run your project in a Docker container.'}
              </p>
            </div>
            {error && (
              <div className="w-full mt-2 p-3 bg-accent-danger/10 border border-accent-danger/20 rounded-md text-left">
                <p className="text-sm text-accent-danger">{error}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleStart}
                  className="mt-2 h-7 text-xs"
                >
                  Retry
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Fake browser chrome */}
            <div className="h-8 bg-[#1e1e1e] flex items-center px-2 gap-2 shrink-0 border-b border-[#333]">
              <div className="flex gap-1.5 px-1">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
              </div>
              <div className="flex-1 bg-[#2d2d2d] rounded-md h-5 flex items-center px-2">
                <span className="text-[10px] text-gray-400 font-mono">
                  localhost:{previewStatus.port}
                </span>
              </div>
              <button
                onClick={handleRefresh}
                className="text-gray-400 hover:text-white transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
              <a
                href={`http://localhost:${previewStatus.port}`}
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
                title="Open in browser"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <iframe
              key={iframeKey}
              src={`http://localhost:${previewStatus.port}`}
              className="flex-1 w-full border-none bg-white"
              title="Live Preview"
            />
          </>
        )}
      </div>
    </div>
  );
}
