import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  monospace?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, label, monospace, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && <label className="text-sm text-text-secondary">{label}</label>}
        <input
          type={type}
          className={cn(
            "flex h-10 w-full rounded-md border bg-bg-secondary px-3 py-2 text-sm text-text-primary file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-text-secondary/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary focus-visible:glow-purple disabled:cursor-not-allowed disabled:opacity-50 transition-all",
            error ? "border-accent-danger focus-visible:ring-accent-danger focus-visible:shadow-[0_0_10px_rgba(255,69,96,0.3)]" : "border-border",
            monospace && "font-mono",
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <span className="text-xs text-accent-danger">{error}</span>}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
