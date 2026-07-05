import { useState, useRef, useEffect } from 'react';
import { useStore, type StoreState } from '@/store/useStore';
import { generateAPI } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Send, Bot } from 'lucide-react';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  'Add error handling',
  'Add input validation',
  'Add comments and documentation',
  'Optimize the code',
  'Add unit tests',
  'Add logging',
];

export function ChatPanel() {
  const currentProject   = useStore((state: StoreState) => state.currentProject);
  const chatMessages     = useStore((state: StoreState) => state.chatMessages);
  const addChatMessage   = useStore((state: StoreState) => state.addChatMessage);
  const addFiles         = useStore((state: StoreState) => state.addFiles);
  const markFileModified = useStore((state: StoreState) => state.markFileModified);
  const toast = useToast();

  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isThinking]);

  const handleSend = async (text?: string) => {
    const instruction = (text ?? input).trim();
    if (!instruction || !currentProject || isThinking) return;

    addChatMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content: instruction,
      created_at: new Date().toISOString(),
    });
    setInput('');
    setIsThinking(true);

    try {
      const res = await generateAPI.modify(currentProject.id, instruction);
      const data = res.data as {
        modified_files?: string[];
        files?: Record<string, string>;
        message?: string;
      };

      const modifiedFiles = data.modified_files ?? [];
      const updatedFiles  = data.files ?? {};

      if (Object.keys(updatedFiles).length > 0) {
        addFiles(updatedFiles);
        modifiedFiles.forEach((path) => markFileModified(path));
      }

      const responseContent =
        modifiedFiles.length > 0
          ? `Modified ${modifiedFiles.length} file${modifiedFiles.length > 1 ? 's' : ''}:\n${modifiedFiles.map((f) => `• ${f}`).join('\n')}`
          : "I've analyzed your request but no files needed to change.";

      addChatMessage({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: responseContent,
        created_at: new Date().toISOString(),
      });

      if (modifiedFiles.length > 0) {
        toast.success(
          `Modified ${modifiedFiles.length} file${modifiedFiles.length > 1 ? 's' : ''} successfully`,
          'Modification Successful'
        );
      } else {
        toast.info('No files were modified');
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Sorry, I encountered an error while modifying the code.';
      addChatMessage({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: message,
        created_at: new Date().toISOString(),
      });
      toast.error(message, 'Modification Failed');
    } finally {
      setIsThinking(false);
    }
  };

  const handleSuggestion = (s: string) => { setInput(s); handleSend(s); };

  return (
    <div className="w-80 h-full bg-bg-secondary border-l border-border flex flex-col shrink-0">
      <div className="h-10 border-b border-border flex items-center justify-between px-4 shrink-0">
        <span className="font-mono text-[10px] tracking-widest text-text-secondary uppercase">AI Assistant</span>
        <div className="w-2 h-2 rounded-full bg-accent-primary animate-pulse glow-purple" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {chatMessages.length === 0 && !isThinking && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3 text-text-secondary">
            <Bot className="w-8 h-8 opacity-30" />
            <p className="text-sm">Ask AutoDev AI to modify your project</p>
          </div>
        )}

        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex flex-col gap-1 max-w-[90%]',
              msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
            )}
          >
            <div
              className={cn(
                'px-3 py-2 rounded-xl text-sm relative glass',
                msg.role === 'user'
                  ? 'bg-accent-primary/20 border-accent-primary/30'
                  : 'bg-bg-tertiary border-border'
              )}
            >
              {msg.role === 'assistant' && (
                <div className="absolute -left-2 -top-2 w-5 h-5 bg-bg-primary border border-border rounded-full flex items-center justify-center">
                  <Bot className="w-3 h-3 text-accent-secondary" />
                </div>
              )}
              <div className="whitespace-pre-wrap font-sans leading-relaxed text-text-primary">
                {msg.content}
              </div>
            </div>
            <span className="text-[10px] text-text-secondary">
              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}

        {isThinking && (
          <div className="self-start px-4 py-2 rounded-xl glass bg-bg-tertiary border-border flex items-center gap-1.5">
            <span className="text-sm text-text-secondary font-sans">AutoDev is thinking</span>
            <div className="flex gap-0.5">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="w-1.5 h-1.5 bg-accent-primary rounded-full animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border bg-bg-secondary flex flex-col gap-2 shrink-0">
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.slice(0, 4).map((s: string) => (
            <button
              key={s}
              onClick={() => handleSuggestion(s)}
              disabled={isThinking}
              className="px-2 py-1 rounded-full border border-border bg-bg-tertiary text-[10px] text-text-secondary hover:text-text-primary hover:border-accent-primary/50 transition-colors disabled:opacity-40"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative flex items-end">
          <textarea
            value={input}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask AutoDev AI..."
            disabled={isThinking}
            className="w-full bg-bg-primary border border-border rounded-lg p-2.5 pr-10 text-sm text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent-primary resize-none min-h-[60px] max-h-[120px] disabled:opacity-50"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleSend()}
            disabled={!input.trim() || isThinking}
            className="absolute right-1 bottom-1 h-8 w-8 p-0 text-accent-primary hover:bg-accent-primary/10"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
