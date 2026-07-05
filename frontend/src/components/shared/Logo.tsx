import { cn } from "@/lib/utils"

export function Logo({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg', className?: string }) {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl",
  }
  
  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  }

  return (
    <div className={cn("flex items-center gap-2 group transition-all", className)}>
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 bg-accent-primary rounded-full blur-md opacity-40 group-hover:opacity-70 transition-opacity"></div>
        <svg 
          className={cn("text-accent-primary relative z-10", iconSizes[size])} 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2.5" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      </div>
      <div className={cn("font-display font-bold tracking-tight flex items-center", sizes[size])}>
        <span className="bg-clip-text text-transparent bg-gradient-to-r from-accent-primary to-accent-secondary">AutoDev</span>
        <span className="text-accent-secondary ml-1.5">AI</span>
      </div>
    </div>
  )
}
