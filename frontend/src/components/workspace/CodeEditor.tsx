import { useEffect, useState, useRef } from 'react';
import Editor, { useMonaco } from '@monaco-editor/react';
import { useStore, type StoreState } from '@/store/useStore';
import { filesAPI } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Copy, Save, Check } from 'lucide-react';
import { Logo } from '@/components/shared/Logo';

const getLanguage = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'c': case 'h': return 'c';
    case 'java':        return 'java';
    case 'py':          return 'python';
    case 'md':          return 'markdown';
    case 'txt':         return 'plaintext';
    case 'json':        return 'json';
    case 'xml':         return 'xml';
    case 'yaml': case 'yml': return 'yaml';
    default:
      if (path.endsWith('Dockerfile')) return 'dockerfile';
      return 'plaintext';
  }
};

export function CodeEditor() {
  const monaco        = useMonaco();
  const selectedFile  = useStore((state: StoreState) => state.selectedFile);
  const currentProject= useStore((state: StoreState) => state.currentProject);
  const updateFile    = useStore((state: StoreState) => state.updateFile);
  const toast = useToast();

  const [content, setContent] = useState('');
  const [isSaved, setIsSaved] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (monaco) {
      monaco.editor.defineTheme('autodev-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors: {
          'editor.background': '#0F0F1A',
          'editor.selectionBackground': '#6C63FF33',
          'editor.lineHighlightBackground': '#141428',
        },
      });
      monaco.editor.setTheme('autodev-dark');
    }
  }, [monaco]);

  useEffect(() => {
    if (selectedFile && currentProject?.files) {
      setContent(currentProject.files[selectedFile] || '');
      setIsSaved(true);
    }
  }, [selectedFile, currentProject?.files]);

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) {
      setContent(value);
      setIsSaved(false);
    }
  };

  const handleSave = async () => {
    if (!selectedFile || !currentProject || isSaving) return;
    setIsSaving(true);
    try {
      await filesAPI.updateFile(currentProject.id, selectedFile, content);
      updateFile(selectedFile, content);
      setIsSaved(true);
      toast.success(`${selectedFile.split('/').pop()} saved`, 'File Saved');
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to save file';
      toast.error(detail, 'Error Saving File');
    } finally {
      setIsSaving(false);
    }
  };

  // Stable ref so the Monaco keybinding always calls the latest save
  const saveRef = useRef(handleSave);
  useEffect(() => { saveRef.current = handleSave; }, [handleSave]);

  const handleEditorMount = (
    editor: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[0],
    mon: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[1]
  ) => {
    editor.addCommand(mon.KeyMod.CtrlCmd | mon.KeyCode.KeyS, () => {
      saveRef.current();
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    toast.info('Copied file contents to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  if (!selectedFile || !currentProject) {
    return (
      <div className="flex-1 h-full bg-bg-primary flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-5">
          <Logo size="lg" className="scale-150" />
        </div>
        <p className="text-text-secondary z-10 font-mono">Select a file from the explorer</p>
      </div>
    );
  }

  return (
    <div className="flex-1 h-full flex flex-col bg-bg-primary min-w-0">
      <div className="h-10 border-b border-border flex items-center justify-between px-2 bg-bg-secondary shrink-0">
        <div className="flex items-center h-full">
          <div className="h-full px-4 flex items-center border-b-2 border-accent-primary bg-bg-primary text-text-primary">
            <span className="font-mono text-sm">{selectedFile.split('/').pop()}</span>
            {!isSaved && <span className="ml-2 w-2 h-2 rounded-full bg-text-primary animate-pulse" />}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-8 px-2 text-text-secondary hover:text-text-primary" title="Copy">
            {copied ? <Check className="w-4 h-4 text-accent-success" /> : <Copy className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleSave} disabled={isSaved || isSaving} className="h-8 px-2 text-text-secondary hover:text-text-primary" title="Save (Ctrl+S)">
            <Save className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="flex-1 relative">
        <Editor
          height="100%"
          language={getLanguage(selectedFile)}
          theme="autodev-dark"
          value={content}
          onChange={handleEditorChange}
          onMount={handleEditorMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'JetBrains Mono',
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            renderWhitespace: 'none',
          }}
        />
      </div>
    </div>
  );
}
