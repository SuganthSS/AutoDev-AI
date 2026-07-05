import { Badge } from "@/components/ui/Badge"
import { Loader2, XCircle } from "lucide-react"

type Status = 'analyzing' | 'planning' | 'generating' | 'ready' | 'error';

export function StatusBadge({ status }: { status: Status }) {
  if (status === 'analyzing' || status === 'planning') {
    return (
      <Badge variant="amber" className="gap-1.5 px-3 py-1 relative group">
        <div className="absolute inset-0 bg-accent-warning rounded-full blur-md opacity-20"></div>
        <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
        <span className="relative z-10 capitalize">{status}</span>
      </Badge>
    )
  }
  
  if (status === 'generating') {
    return (
      <Badge variant="cyan" className="gap-1.5 px-3 py-1 relative group">
        <div className="absolute inset-0 bg-accent-secondary rounded-full blur-md opacity-20"></div>
        <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
        <span className="relative z-10">Generating...</span>
      </Badge>
    )
  }

  if (status === 'ready') {
    return (
      <Badge variant="green" className="gap-1.5 px-3 py-1 relative group">
        <div className="absolute inset-0 bg-accent-success rounded-full blur-md opacity-20"></div>
        <div className="w-2 h-2 rounded-full bg-accent-success relative z-10"></div>
        <span className="relative z-10">Ready</span>
      </Badge>
    )
  }

  return (
    <Badge variant="red" className="gap-1.5 px-3 py-1 relative group">
      <div className="absolute inset-0 bg-accent-danger rounded-full blur-md opacity-20"></div>
      <XCircle className="w-3.5 h-3.5 relative z-10" />
      <span className="relative z-10">Error</span>
    </Badge>
  )
}
