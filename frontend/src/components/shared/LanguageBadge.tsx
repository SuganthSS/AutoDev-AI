import { Badge } from "@/components/ui/Badge"

export function LanguageBadge({ language }: { language: string }) {
  const lang = language.toLowerCase();
  
  if (lang === 'c') {
    return (
      <Badge variant="amber" className="font-mono gap-1.5">
        <span className="w-4 h-4 flex items-center justify-center bg-accent-warning/20 rounded text-accent-warning text-[10px] font-bold">C</span>
        C
      </Badge>
    )
  }
  
  if (lang === 'java') {
    return (
      <Badge variant="red" className="font-mono gap-1.5">
        <span className="w-4 h-4 flex items-center justify-center bg-accent-danger/20 rounded text-accent-danger text-[10px] font-bold">J</span>
        Java
      </Badge>
    )
  }
  
  if (lang === 'python') {
    return (
      <Badge variant="cyan" className="font-mono gap-1.5">
        <span className="w-4 h-4 flex items-center justify-center bg-accent-secondary/20 rounded text-accent-secondary text-[10px] font-bold">P</span>
        Python
      </Badge>
    )
  }
  
  return <Badge variant="gray" className="font-mono">{language}</Badge>
}
