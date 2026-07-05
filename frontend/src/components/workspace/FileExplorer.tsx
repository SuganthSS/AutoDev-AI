import { useState, useMemo } from 'react';
import { FileTreeNode } from '@/types';
import { useStore, type StoreState } from '@/store/useStore';
import { filesAPI } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { ChevronRight, ChevronDown, Folder, File as FileIcon, FileCode, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

function buildFileTree(files: Record<string, string>): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  for (const path of Object.keys(files)) {
    const parts = path.split('/');
    let currentLevel = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      let existingNode = currentLevel.find((n) => n.name === part);
      if (!existingNode) {
        existingNode = {
          name: part,
          path: parts.slice(0, i + 1).join('/'),
          type: isFile ? 'file' : 'folder',
          children: isFile ? undefined : [],
        };
        currentLevel.push(existingNode);
      }
      if (!isFile) currentLevel = existingNode.children!;
    }
  }

  const sortNodes = (nodes: FileTreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach((n) => { if (n.children) sortNodes(n.children); });
  };
  sortNodes(root);
  return root;
}

const getFileIcon = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'c': case 'h': return <FileCode className="w-3.5 h-3.5 text-accent-warning" />;
    case 'java':        return <FileCode className="w-3.5 h-3.5 text-accent-danger" />;
    case 'py':          return <FileCode className="w-3.5 h-3.5 text-accent-secondary" />;
    case 'md':          return <FileText className="w-3.5 h-3.5 text-text-secondary" />;
    default:
      if (name === 'Dockerfile') return <FileIcon className="w-3.5 h-3.5 text-accent-secondary" />;
      return <FileIcon className="w-3.5 h-3.5 text-text-secondary" />;
  }
};

function FileNode({ node, level = 0 }: { node: FileTreeNode; level?: number }) {
  const [isOpen, setIsOpen] = useState(true);
  const currentProject  = useStore((state: StoreState) => state.currentProject);
  const selectedFile    = useStore((state: StoreState) => state.selectedFile);
  const setSelectedFile = useStore((state: StoreState) => state.setSelectedFile);
  const updateFile      = useStore((state: StoreState) => state.updateFile);
  const modifiedFiles   = useStore((state: StoreState) => state.modifiedFiles);
  const toast = useToast();

  const isSelected = selectedFile === node.path;
  const isModified = modifiedFiles.has(node.path);

  const handleClick = async () => {
    if (node.type === 'folder') { setIsOpen(!isOpen); return; }
    if (!currentProject) return;

    setSelectedFile(node.path);

    try {
      const res = await filesAPI.getFile(currentProject.id, node.path);
      updateFile(node.path, res.data.content);
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to fetch file content';
      toast.error(detail);
    }
  };

  if (node.type === 'folder') {
    return (
      <div className="flex flex-col">
        <div
          className="flex items-center gap-1.5 py-1 px-2 hover:bg-white/5 cursor-pointer text-text-primary"
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          onClick={handleClick}
        >
          {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-text-secondary" /> : <ChevronRight className="w-3.5 h-3.5 text-text-secondary" />}
          <Folder className="w-3.5 h-3.5 text-accent-primary" />
          <span className="font-mono text-xs">{node.name}</span>
        </div>
        {isOpen && node.children?.map((child: any, i: number) => (
          <FileNode key={`${child.path}-${i}`} node={child} level={level + 1} />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center justify-between py-1 px-2 cursor-pointer transition-colors border-l-2',
        isSelected
          ? 'border-accent-primary bg-accent-primary/10 text-text-primary'
          : 'border-transparent hover:bg-white/5 text-text-secondary hover:text-text-primary'
      )}
      style={{ paddingLeft: `${level * 12 + 24}px` }}
      onClick={handleClick}
    >
      <div className="flex items-center gap-1.5 overflow-hidden">
        {getFileIcon(node.name)}
        <span className="font-mono text-xs truncate">{node.name}</span>
      </div>
      {isModified && (
        <span className="w-1.5 h-1.5 rounded-full bg-accent-warning mr-1 shrink-0" title="Modified by AI" />
      )}
    </div>
  );
}

export function FileExplorer() {
  const currentProject = useStore((state: StoreState) => state.currentProject);

  const fileTree = useMemo(() => {
    if (!currentProject?.files) return [];
    return buildFileTree(currentProject.files);
  }, [currentProject?.files]);

  return (
    <div className="w-60 h-full bg-bg-secondary border-r border-border flex flex-col shrink-0">
      <div className="h-8 flex items-center px-4 pt-2">
        <span className="text-[10px] font-mono tracking-widest text-text-secondary uppercase">Explorer</span>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {fileTree.map((node: any, i: number) => (
          <FileNode key={`${node.path}-${i}`} node={node} />
        ))}
      </div>
    </div>
  );
}
