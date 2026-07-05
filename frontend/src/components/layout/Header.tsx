import { Logo } from "@/components/shared/Logo"
import { LanguageBadge } from "@/components/shared/LanguageBadge"
import { Button } from "@/components/ui/Button"
import { LogOut } from "lucide-react"
import { useStore } from "@/store/useStore"
import { Link } from "react-router-dom"

export function Header({ isWorkspace = false }: { isWorkspace?: boolean }) {
  const user = useStore(state => state.user)
  const logout = useStore(state => state.logout)
  const currentProject = useStore(state => state.currentProject)

  return (
    <header className="h-[52px] bg-bg-tertiary/80 backdrop-blur-md border-b border-border flex items-center justify-between px-4 shrink-0 z-50">
      <div className="flex items-center gap-6">
        <Link to="/dashboard" className="outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-md">
          <Logo size="sm" />
        </Link>
      </div>

      {isWorkspace && currentProject && (
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
          <span className="font-mono text-sm font-medium tracking-tight text-text-primary">
            {currentProject.name}
          </span>
          <LanguageBadge language={currentProject.language} />
        </div>
      )}

      <div className="flex items-center gap-4">
        <span className="text-sm text-text-secondary hidden sm:inline-block">
          {user?.email}
        </span>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => logout()}>
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </header>
  )
}
