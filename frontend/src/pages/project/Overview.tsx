import { useParams } from 'react-router-dom'
import { useOverview } from '../../hooks/useOverview'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { EmptyState } from '../../components/ui/EmptyState'
import { ratio } from '../../lib/progress'

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card">
      <div className="text-xs text-ink-3">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-ink">{value}</div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card">
      <div className="text-xs text-ink-3">{title}</div>
      <div className="mt-2 space-y-2">{children}</div>
    </div>
  )
}

function Row({ title, sub, color }: { title: string; sub?: string | null; color?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />}
      <span className="min-w-0 flex-1 truncate text-ink">{title}</span>
      {sub && <span className="shrink-0 text-xs text-ink-3">{sub}</span>}
    </div>
  )
}

const activityColor: Record<string, string> = {
  task: 'var(--color-doing)',
  bug: 'var(--color-critical)',
  doc: 'var(--color-minor)',
  devlog: 'var(--color-done)',
}

export default function Overview() {
  const { projectId } = useParams()
  const { data, isLoading } = useOverview(projectId!)

  if (isLoading) return <div className="text-sm text-ink-2">加载中…</div>
  if (!data) return <EmptyState title="项目不存在" description="该项目可能已被删除" />

  const { project, currentPhase, stats, runningTasks, pendingBugs, recentActivities, dueSoon, latestDevlog } = data
  const phasePercent = currentPhase
    ? Math.round((currentPhase.itemsDone / Math.max(currentPhase.itemsTotal, 1)) * 100)
    : 0

  return (
    <div>
      <h1 className="text-[26px] font-semibold text-ink">{project.name}</h1>

      {currentPhase && (
        <div className="mt-6 flex items-center gap-5 rounded-card border border-line bg-surface p-5 shadow-card">
          <ProgressRing percent={phasePercent} />
          <div className="min-w-0">
            <div className="text-xs text-ink-3">当前阶段</div>
            <div className="mt-1 text-base font-semibold text-ink">{currentPhase.name}</div>
            <div className="mt-1 text-sm text-ink-2">{currentPhase.goalQuestion}</div>
            <div className="mt-2 text-xs text-ink-3">
              剩余 {currentPhase.daysLeft} 天 · 已完成 {ratio(currentPhase.itemsDone, currentPhase.itemsTotal)}
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="未完成任务" value={stats.openTasks} />
        <StatCard label="本周完成" value={stats.weekDone} />
        <StatCard label="未解决 Bug" value={stats.openBugs} />
        <StatCard label="本周工时" value={stats.weekHours} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="正在运行">
          {runningTasks.length === 0
            ? <div className="text-xs text-ink-3">暂无进行中的任务</div>
            : runningTasks.map((t) => <Row key={t.id} title={t.title} sub={t.dueDate} />)}
        </Section>

        <Section title="待处理 Bug">
          {pendingBugs.length === 0
            ? <div className="text-xs text-ink-3">暂无待处理 Bug</div>
            : pendingBugs.map((b) => <Row key={b.id} title={b.title} sub={b.version} />)}
        </Section>

        <Section title="最新更新">
          {recentActivities.length === 0
            ? <div className="text-xs text-ink-3">暂无动态</div>
            : recentActivities.map((a) => (
                <Row key={a.id} title={a.title} color={activityColor[a.type] ?? 'var(--color-ink-3)'} />
              ))}
        </Section>

        <Section title="7 天内到期">
          {dueSoon.length === 0
            ? <div className="text-xs text-ink-3">未来 7 天无到期任务</div>
            : dueSoon.map((t) => <Row key={t.id} title={t.title} sub={t.dueDate} />)}
        </Section>
      </div>

      {latestDevlog && (
        <div className="mt-6 rounded-card border border-line bg-surface p-5 shadow-card">
          <div className="text-xs text-ink-3">最新开发日志</div>
          <div className="mt-1 text-sm font-semibold text-ink">{latestDevlog.title}</div>
          <p className="mt-1 text-xs text-ink-2">{latestDevlog.excerpt}</p>
        </div>
      )}
    </div>
  )
}
