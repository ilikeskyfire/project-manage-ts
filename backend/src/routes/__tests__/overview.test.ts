import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-26T00:00:00+08:00'))
  await seedDatabase()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('GET /api/projects/:id/overview', () => {
  it('返回概览聚合数据', async () => {
    const res = await request(app).get('/api/projects/prj_1/overview')

    expect(res.status).toBe(200)

    expect(res.body.currentPhase).toMatchObject({
      name: 'MVP 联调',
      daysLeft: 16,
      itemsDone: 2,
      itemsTotal: 4,
    })

    expect(res.body.stats).toEqual({ openTasks: 6, weekDone: 2, openBugs: 3, weekHours: 11 })

    expect(res.body.runningTasks.map((t: { id: string }) => t.id).sort()).toEqual(['tsk_1', 'tsk_6'])
    expect(res.body.pendingBugs).toHaveLength(3)
    expect(res.body.recentActivities).toHaveLength(5)
    expect(res.body.dueSoon).toHaveLength(2)
    expect(res.body.latestDevlog.title).toBe('第 4 期：数据统计上线')
  })

  it('项目不存在返回 404', async () => {
    const res = await request(app).get('/api/projects/not-exist/overview')

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})
