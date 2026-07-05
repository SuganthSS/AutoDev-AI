import { cn } from "@/lib/utils";
import { Files, MessageSquare, Play, Settings, Download } from "lucide-react";
import { useStore, type StoreState } from "@/store/useStore";
import { filesAPI } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";

interface NavItemProps {
  icon: React.ElementType;
  isActive?: boolean;
  onClick?: () => void;
  title: string;
}

function NavItem({ icon: Icon, isActive, onClick, title }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "w-10 h-10 flex items-center justify-center rounded-xl transition-all relative group outline-none",
        isActive
          ? "bg-accent-primary/20 text-accent-secondary"
          : "text-text-secondary hover:text-text-primary hover:bg-white/5"
      )}
    >
      {isActive && <div className="absolute inset-0 rounded-xl glow-cyan opacity-40" />}
      <Icon className="w-5 h-5 relative z-10" />
    </button>
  );
}

export function Sidebar() {
  const activePanel    = useStore((state: StoreState) => state.activePanel);
  const setActivePanel = useStore((state: StoreState) => state.setActivePanel);
  const currentProject = useStore((state: StoreState) => state.currentProject);
  const toast = useToast();

  const handleDownload = async () => {
    if (!currentProject) return;
    try {
      toast.info('Preparing your download...');
      const response = await filesAPI.download(currentProject.id);
      const url  = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href  = url;
      link.setAttribute('download', `${currentProject.name}.zip`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success(`${currentProject.name}.zip downloaded`, 'Download Complete');
    } catch (error) {
      console.error('Download failed', error);
      toast.error('Failed to download project files', 'Download Failed');
    }
  };

  return (
    <aside className="w-12 h-full bg-bg-tertiary border-r border-border flex flex-col items-center py-4 shrink-0 gap-4">
      <NavItem icon={Files} isActive title="Explorer" />
      <div className="w-6 h-[1px] bg-border my-1" />
      <NavItem icon={MessageSquare} isActive={activePanel === 'chat'} onClick={() => setActivePanel('chat')} title="AI Chat" />
      <NavItem icon={Play} isActive={activePanel === 'preview'} onClick={() => setActivePanel('preview')} title="Live Preview" />
      <div className="mt-auto flex flex-col gap-4">
        <NavItem icon={Download} onClick={handleDownload} title="Download Project" />
        <NavItem icon={Settings} title="Settings" />
      </div>
    </aside>
  );
}
