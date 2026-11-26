import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import dayjs from 'dayjs'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('阶段 phases', () => {
  it('GET 返回 3 个阶段（含清单项）', async () => {
    const res = await request(app).get('/api/projects/prj_1/phases')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(3)
    const pha2 = res.body.items.find((x: { id: string }) => x.id === 'pha_2')
    expect(pha2.items).toHaveLength(4)
  })

  it('POST 新增阶段', async () => {
    const res = await request(app).post('/api/projects/prj_1/phases').send({
      name: '测试阶段',
      goalQuestion: '能否上线？',
      startDate: '2027-01-11',
      endDate: '2027-01-20',
    })

    expect(res.status).toBe(201)
    expect(res.body.name).toBe('测试阶段')
  })

  it('结束日期早于开始日期返回 400', async () => {
    const res = await request(app).post('/api/projects/prj_1/phases').send({
      name: 'x',
      startDate: '2027-01-20',
      endDate: '2027-01-11',
    })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('阶段时间与已有阶段重叠返回 400', async () => {
    const res = await request(app).post('/api/projects/prj_1/phases').send({
      name: '重叠阶段',
      startDate: '2026-11-20',
      endDate: '2026-12-01',
    })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('PATCH 更新清单项（全量覆盖）', async () => {
    const res = await request(app).patch('/api/phases/pha_2').send({
      items: [
        { title: '接口联调', done: true },
        { title: '看板拖拽', done: true },
        { title: '数据统计', done: true },
      ],
    })

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(3)
    expect(res.body.items.filter((i: { done: boolean }) => i.done)).toHaveLength(3)
  })

  it('DELETE 删除阶段', async () => {
    const res = await request(app).delete('/api/phases/pha_1')

    expect(res.status).toBe(204)
    expect(await prisma.phase.findUnique({ where: { id: 'pha_1' } })).toBeNull()
  })
})

describe('里程碑 milestones', () => {
  it('GET 返回 3 个里程碑', async () => {
    const res = await request(app).get('/api/projects/prj_1/milestones')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(3)
  })

  it('POST 新增里程碑', async () => {
    const res = await request(app).post('/api/projects/prj_1/milestones').send({ title: '新里程碑', phaseIds: ['pha_1'] })

    expect(res.status).toBe(201)
    expect(res.body.title).toBe('新里程碑')
    expect(res.body.phaseIds).toEqual(['pha_1'])
    expect(res.body.doneCount).toBe(2)
    expect(res.body.totalCount).toBe(2)
  })

  it('未关联任何阶段返回 400', async () => {
    const res = await request(app).post('/api/projects/prj_1/milestones').send({ title: '缺阶段' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('PATCH 更新里程碑完成度', async () => {
    const res = await request(app).patch('/api/milestones/mls_2').send({ doneCount: 8 })

    expect(res.status).toBe(200)
    expect(res.body.doneCount).toBe(8)
  })

  it('更新阶段清单时自动同步关联里程碑进度', async () => {
    const res = await request(app).patch('/api/phases/pha_2').send({
      items: [
        { title: '接口联调', done: true },
        { title: '看板拖拽', done: true },
        { title: '数据统计', done: true },
        { title: '文档自动保存', done: true },
      ],
    })

    expect(res.status).toBe(200)

    const mls = await prisma.milestone.findUniqueOrThrow({ where: { id: 'mls_2' } })
    expect(mls.doneCount).toBe(4)
    expect(mls.totalCount).toBe(4)
  })

  it('新增里程碑关联多个阶段时自动计算进度与日期', async () => {
    const res = await request(app).post('/api/projects/prj_1/milestones').send({ title: '关联里程碑', phaseIds: ['pha_1', 'pha_2'] })

    expect(res.status).toBe(201)
    expect(res.body.phaseIds).toEqual(['pha_1', 'pha_2'])
    expect(res.body.doneCount).toBe(4)
    expect(res.body.totalCount).toBe(6)
    // 日期取关联阶段的最后一天（pha_2 的 endDate 2026-12-12）
    expect(dayjs(res.body.date).format('YYYY-MM-DD')).toBe('2026-12-12')
  })

  it('DELETE 删除里程碑', async () => {
    const res = await request(app).delete('/api/milestones/mls_1')

    expect(res.status).toBe(204)
    expect(await prisma.milestone.findUnique({ where: { id: 'mls_1' } })).toBeNull()
  })
})
