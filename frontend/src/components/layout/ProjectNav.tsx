import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'

const items = [
  { to: 'overview', label: '概览' },
  { to: 'tasks', label: '任务' },
  { to: 'roadmap', label: '路线图' },
  { to: 'versions', label: '版本' },
  { to: 'calendar', label: '日历' },
  { to: 'time', label: '工时' },
  { to: 'docs', label: '文档' },
  { to: 'bugs', label: 'Bug 追踪' },
  { to: 'devlogs', label: '开发日志' },
]

export function ProjectNav({ projectId }: { projectId: string }) {
  return (
    <nav className="flex flex-col gap-0.5 px-3">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={`/p/${projectId}/${item.to}`}
          className={({ isActive }) =>
            cn(
              'rounded-control px-3 py-2 text-sm text-ink-2 transition-colors hover:bg-bg',
              isActive && 'bg-primary-soft text-primary',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
