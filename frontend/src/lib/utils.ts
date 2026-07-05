import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

export function getFileIcon(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase()
  const icons: Record<string, string> = {
    c: '🔵', h: '🔷', java: '☕',
    py: '🐍', md: '📝', txt: '📄',
    json: '📋', xml: '📰', yml: '⚙️',
    yaml: '⚙️', dockerfile: '🐳',
    makefile: '🔧', gitignore: '👁️',
  }
  if (filename.toLowerCase() === 'dockerfile') return '🐳'
  if (filename.toLowerCase() === 'makefile') return '🔧'
  return icons[ext || ''] || '📄'
}

export function detectLanguage(filepath: string): string {
  const filename = filepath.split('/').pop() || ''
  const ext = filename.split('.').pop()?.toLowerCase()
  
  if (filename.toLowerCase() === 'dockerfile') return 'dockerfile'
  if (filename.toLowerCase() === 'makefile') return 'makefile'
  
  const langMap: Record<string, string> = {
    c: 'c', h: 'c',
    java: 'java',
    py: 'python',
    md: 'markdown',
    json: 'json',
    xml: 'xml',
    yml: 'yaml', yaml: 'yaml',
    txt: 'plaintext',
    sh: 'shell',
    sql: 'sql',
  }
  return langMap[ext || ''] || 'plaintext'
}
