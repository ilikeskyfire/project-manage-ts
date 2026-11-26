import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { cn } from '../../lib/cn'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useBugs, useCreateBug, useDeleteBug, useUpdateBug } from '../../hooks/useBugs'
import { useVersions } from '../../hooks/useVersions'
import type { Bug, BugSeverity } from '../../types/api'

const SEVERITIES: { value: BugSeverity; label: string; color: string }[] = [
  { value: 'critical', label: '致命', color: '#C93C3C' },
  { value: 'major', label: '严重', color: '#E4552B' },
  { value: 'normal', label: '一般', color: '#E8A33D' },
  { value: 'minor', label: '轻微', color: '#5B8DEF' },
]

function BugModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId: string }) {
  const createBug = useCreateBug(projectId)
  const versions = useVersions(projectId).data?.items ?? []
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [descPreview, setDescPreview] = useState(false)
  const [version, setVersion] = useState('')
  const [severity, setSeverity] = useState<BugSeverity>('normal')
  const [error, setError] = useState('')

  if (!open) return null

  async function submit(): Promise<void> {
    if (!title.trim()) {
      setError('标题不能为空')
      return
    }
    await createBug.mutateAsync({ title: title.trim(), description, version, severity })
    setTitle('')
    setDescription('')
    setVersion('')
    setSeverity('normal')
    setError('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-card bg-surface p-6 shadow-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-ink">记录 Bug</h2>
        <div className="mt-4 space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="标题" className="w-full rounded-control border border-line px-3 py-2 text-sm" />
          {error && <div className="text-xs text-critical">{error}</div>}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-2">描述 / 复现步骤</span>
              <button type="button" onClick={() => setDescPreview((v) => !v)} className="text-xs text-primary">
                {descPreview ? '编辑' : '预览'}
              </button>
            </div>
            {descPreview ? (
              <div className="prose mt-1 min-h-20 rounded-control border border-line px-3 py-2 text-sm text-ink">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{description || '暂无描述'}</ReactMarkdown>
              </div>
            ) : (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="描述 / 复现步骤"
                className="mt-1 w-full rounded-control border border-line px-3 py-2 text-sm"
              />
            )}
          </div>
          <select value={version} onChange={(e) => setVersion(e.target.value)} className="w-full rounded-control border border-line px-3 py-2 text-sm">
            <option value="">选择版本</option>
            {versions.map((v) => (
              <option key={v.id} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
          <select value={severity} onChange={(e) => setSeverity(e.target.value as BugSeverity)} className="w-full rounded-control border border-line px-3 py-2 text-sm">
            {SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-control border border-line px-4 py-2 text-sm text-ink-2">取消</button>
          <button type="button" onClick={submit} className="rounded-control bg-primary px-4 py-2 text-sm text-white">保存</button>
        </div>
      </div>
    </div>
  )
}

export default function Bugs() {
  const { projectId } = useParams()
  const [severity, setSeverity] = useState<string>()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const all = useBugs(projectId!).data?.items ?? []
  const filtered = useBugs(projectId!, { severity, q: search }).data?.items ?? []
  const updateBug = useUpdateBug(projectId!)
  const deleteBug = useDeleteBug(projectId!)

  const sevOf = (b: Bug) => SEVERITIES.find((s) => s.value === b.severity)!
  const countBy = (v: BugSeverity) => all.filter((b) => b.severity === v).length
  const resolvedCount = all.filter((b) => b.status === 'resolved').length

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] font-semibold text-ink">Bug 追踪</h1>
        <div className="flex gap-2">
          <a
            href={`/api/projects/${projectId}/bugs/export.csv`}
            download
            className="rounded-control border border-line px-3 py-2 text-sm text-ink-2 hover:bg-bg"
          >
            导出 Excel
          </a>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-control bg-primary px-4 py-2 text-sm text-white hover:bg-primary-hover">
            + 记录 Bug
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-3">
        {SEVERITIES.map((s) => (
          <div key={s.value} className="rounded-card border border-line bg-surface p-3 text-center shadow-card">
            <div className="text-xs" style={{ color: s.color }}>{s.label}</div>
            <div className="mt-1 text-xl font-semibold text-ink">{countBy(s.value)}</div>
          </div>
        ))}
        <div className="rounded-card border border-line bg-surface p-3 text-center shadow-card">
          <div className="text-xs text-ink-3">已解决</div>
          <div className="mt-1 text-xl font-semibold text-ink">{resolvedCount}</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索 Bug…" className="rounded-control border border-line px-3 py-2 text-sm" />
        <button type="button" onClick={() => setSeverity(undefined)} className={cn('rounded-tag border border-line px-3 py-1 text-xs', !severity && 'bg-primary text-white')}>
          全部
        </button>
        {SEVERITIES.map((s) => (
          <button key={s.value} type="button" onClick={() => setSeverity(s.value)} className={cn('rounded-tag border border-line px-3 py-1 text-xs', severity === s.value && 'bg-primary text-white')}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-surface py-12 text-center text-sm text-ink-3">暂无 Bug</div>
        ) : (
          filtered.map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: sevOf(b).color }} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-ink">{b.title}</div>
                <div className="mt-0.5 text-xs text-ink-3">{b.version || '—'} · {sevOf(b).label}</div>
              </div>
              <span className={cn('rounded-tag px-2 py-0.5 text-xs', b.status === 'open' ? 'bg-testing/20 text-testing' : 'bg-done/20 text-done')}>
                {b.status === 'open' ? '待处理' : '已解决'}
              </span>
              <button type="button" onClick={() => updateBug.mutate({ bugId: b.id, data: { status: b.status === 'open' ? 'resolved' : 'open' } })} className="text-xs text-primary">
                {b.status === 'open' ? '标记解决' : '重新打开'}
              </button>
              <button type="button" onClick={() => deleteBug.mutate(b.id)} className="text-xs text-ink-3 hover:text-critical">
                删除
              </button>
            </div>
          ))
        )}
      </div>

      <BugModal open={modalOpen} onClose={() => setModalOpen(false)} projectId={projectId!} />
    </div>
  )
}
