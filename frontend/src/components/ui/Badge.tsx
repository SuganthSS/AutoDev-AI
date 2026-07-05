import * as React from "react"
import { cn } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'purple' | 'cyan' | 'green' | 'amber' | 'red' | 'gray'
}

function Badge({ className, variant = "gray", ...props }: BadgeProps) {
  const variants = {
    purple: "bg-accent-primary/15 text-accent-primary border-accent-primary/20",
    cyan: "bg-accent-secondary/15 text-accent-secondary border-accent-secondary/20",
    green: "bg-accent-success/15 text-accent-success border-accent-success/20",
    amber: "bg-accent-warning/15 text-accent-warning border-accent-warning/20",
    red: "bg-accent-danger/15 text-accent-danger border-accent-danger/20",
    gray: "bg-bg-tertiary text-text-secondary border-border",
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-accent-secondary focus:ring-offset-2",
        variants[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
