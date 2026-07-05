import { cn } from "@/lib/utils"

export function DotGrid({ className }: { className?: string }) {
  return (
    <div className={cn("absolute inset-0 pointer-events-none overflow-hidden z-0", className)}>
      <div className="absolute inset-0 dot-grid animate-dot-fade"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg-primary/50 to-bg-primary"></div>
    </div>
  )
}
