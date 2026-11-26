import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { UserMenu } from './UserMenu'
import { resetData } from '../../api/dev'
import type { User } from '../../types/api'

export function TopBar({ user }: { user: User }) {
  const qc = useQueryClient()
  const nav = useNavigate()

  async function handleReset(): Promise<void> {
    if (!window.confirm('确定重置演示数据？所有改动将被清除。')) return
    await resetData()
    qc.clear()
    nav('/')
  }

  function handleLogout(): void {
    window.alert('演示环境不提供退出登录')
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-surface px-8">
      <div className="text-sm text-ink-2">工作台</div>
      <UserMenu user={user} onReset={handleReset} onLogout={handleLogout} />
    </header>
  )
}
