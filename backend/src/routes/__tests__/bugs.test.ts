import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('Bug 追踪', () => {
  it('GET 返回 4 条 Bug', async () => {
    const res = await request(app).get('/api/projects/prj_1/bugs')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(4)
  })

  it('severity 筛选', async () => {
    const res = await request(app).get('/api/projects/prj_1/bugs?severity=major')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(1)
    expect(res.body.items[0].severity).toBe('major')
  })

  it('POST 记录 Bug', async () => {
    const res = await request(app).post('/api/projects/prj_1/bugs').send({
      title: '新 Bug',
      description: '复现步骤…',
      version: 'v0.2.1',
      severity: 'critical',
    })

    expect(res.status).toBe(201)
    expect(res.body.severity).toBe('critical')
    expect(res.body.status).toBe('open')
  })

  it('记录 Bug 后自动生成「待办」任务并关联', async () => {
    const res = await request(app).post('/api/projects/prj_1/bugs').send({
      title: '联动 Bug',
      description: '描述',
    })

    expect(res.status).toBe(201)
    expect(res.body.status).toBe('open')
    expect(res.body.taskId).not.toBeNull()

    const task = await prisma.task.findUniqueOrThrow({ where: { id: res.body.taskId } })
    const todo = await prisma.taskStatus.findFirstOrThrow({ where: { projectId: 'prj_1', name: '待办' } })
    expect(task.statusId).toBe(todo.id)
    expect(task.title).toBe('联动 Bug')
  })

  it('PATCH 状态切换写入 resolvedAt', async () => {
    const res = await request(app).patch('/api/bugs/bug_1').send({ status: 'resolved' })

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('resolved')
    expect(res.body.resolvedAt).not.toBeNull()
  })

  it('CSV 导出含 BOM', async () => {
    const res = await request(app).get('/api/projects/prj_1/bugs/export.csv')

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/csv')
    expect(res.text.charCodeAt(0)).toBe(0xfeff)
  })

  it('DELETE 删除 Bug', async () => {
    const res = await request(app).delete('/api/bugs/bug_4')

    expect(res.status).toBe(204)
  })
})
