import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { TopBar } from './TopBar'
import { ProjectNav } from './ProjectNav'
import { AiAssistant } from '../feature/AiAssistant'
import { CommandPalette } from '../feature/CommandPalette'
import type { User } from '../../types/api'

export function AppShell({
  user,
  projectId,
  children,
}: {
  user: User
  projectId?: string
  children: ReactNode
}) {
  const [aiOpen, setAiOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      } else if (e.key === 'F2') {
        e.preventDefault()
        setAiOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setAiOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex h-full">
      <aside className="w-[260px] shrink-0 border-r border-line bg-surface">
        <div className="flex h-16 items-center px-5 text-sm font-semibold text-ink">DevHub</div>
        {projectId ? (
          <ProjectNav projectId={projectId} />
        ) : (
          <nav className="px-5 text-sm text-ink-3">项目导航</nav>
        )}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar user={user} />
        <main className="flex-1 overflow-auto px-8 py-8">{children}</main>
      </div>
      <button
        type="button"
        onClick={() => setAiOpen(true)}
        className="fixed bottom-6 right-6 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-sm text-white shadow-modal hover:bg-primary-hover"
      >
        AI
      </button>
      <AiAssistant open={aiOpen} onClose={() => setAiOpen(false)} projectId={projectId} />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
