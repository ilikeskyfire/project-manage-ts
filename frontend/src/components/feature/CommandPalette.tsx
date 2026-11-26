import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../../hooks/useProjects'

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const projects = useProjects().data?.items ?? []

  if (!open) return null

  const filtered = projects.filter((p) => !q.trim() || p.name.includes(q.trim())).slice(0, 8)

  return (
    <div className="fixed inset-0 z-50 bg-ink/30" onClick={onClose}>
      <div className="mx-auto mt-24 w-full max-w-lg rounded-card bg-surface p-3 shadow-modal" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索项目…"
          className="w-full rounded-control border border-line px-3 py-2 text-sm outline-none"
        />
        <div className="mt-2 max-h-72 space-y-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-2 py-3 text-sm text-ink-3">没有匹配的项目</div>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  nav(`/p/${p.id}/overview`)
                  onClose()
                }}
                className="block w-full rounded-control px-2 py-2 text-left text-sm text-ink hover:bg-bg"
              >
                {p.name}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
