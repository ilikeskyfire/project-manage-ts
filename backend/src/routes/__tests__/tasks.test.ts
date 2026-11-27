import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('GET /api/projects/:id/tasks', () => {
  it('返回项目任务列表（含子任务）', async () => {
    const res = await request(app).get('/api/projects/prj_1/tasks')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(8)

    const t = res.body.items.find((x: { id: string }) => x.id === 'tsk_1')
    expect(t.labels).toEqual(['前端'])
    expect(t.subtasks).toHaveLength(2)
  })
})

describe('POST /api/projects/:id/tasks', () => {
  it('创建任务默认落在第一列', async () => {
    const res = await request(app).post('/api/projects/prj_1/tasks').send({
      title: '新任务',
      priority: 'medium',
      labels: ['前端'],
    })

    expect(res.status).toBe(201)
    expect(res.body.title).toBe('新任务')

    const task = await prisma.task.findUniqueOrThrow({ where: { id: res.body.id } })
    const firstStatus = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1' },
      orderBy: { order: 'asc' },
    })
    expect(task.statusId).toBe(firstStatus.id)
  })

  it('缺少标题返回 400', async () => {
    const res = await request(app).post('/api/projects/prj_1/tasks').send({})

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })
})

describe('PATCH /api/tasks/:id', () => {
  it('移动到已完成列写入 completedAt', async () => {
    const doneStatus = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1', isDone: true },
    })

    const res = await request(app).patch('/api/tasks/tsk_1').send({ statusId: doneStatus.id })

    expect(res.status).toBe(200)
    expect(res.body.completedAt).not.toBeNull()
  })

  it('从已完成列移出清空 completedAt', async () => {
    const doingStatus = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1', isDone: false },
      orderBy: { order: 'asc' },
    })

    const res = await request(app).patch('/api/tasks/tsk_5').send({ statusId: doingStatus.id })

    expect(res.status).toBe(200)
    expect(res.body.completedAt).toBeNull()
  })

  it('任务移到已完成列时联动关联 Bug 变为待验收', async () => {
    const bugRes = await request(app).post('/api/projects/prj_1/bugs').send({ title: '联动 bug', severity: 'major' })
    const doneStatus = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1', isDone: true },
    })

    const res = await request(app).patch(`/api/tasks/${bugRes.body.taskId}`).send({ statusId: doneStatus.id })

    expect(res.status).toBe(200)

    const bug = await prisma.bug.findUniqueOrThrow({ where: { id: bugRes.body.id } })
    expect(bug.status).toBe('pending_accept')
    expect(bug.resolvedAt).toBeNull()
  })
})

describe('DELETE /api/tasks/:id', () => {
  it('删除任务', async () => {
    const res = await request(app).delete('/api/tasks/tsk_1')

    expect(res.status).toBe(204)
    expect(await prisma.task.findUnique({ where: { id: 'tsk_1' } })).toBeNull()
  })
})

describe('任务状态列', () => {
  it('GET 返回 4 个默认状态列', async () => {
    const res = await request(app).get('/api/projects/prj_1/task-statuses')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(4)
    expect(res.body.items.map((s: { name: string }) => s.name)).toEqual(['待办', '进行中', '待测试', '已完成'])
  })

  it('新增状态列', async () => {
    const res = await request(app).post('/api/projects/prj_1/task-statuses').send({ name: '已发布', color: '#888888' })

    expect(res.status).toBe(201)
    expect(res.body.name).toBe('已发布')
  })

  it('删除状态列时任务迁移到待办', async () => {
    const doing = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1', name: '进行中' },
    })
    const before = await prisma.task.count({ where: { statusId: doing.id } })

    const res = await request(app).delete(`/api/task-statuses/${doing.id}`)

    expect(res.status).toBe(204)
    const todo = await prisma.taskStatus.findFirstOrThrow({
      where: { projectId: 'prj_1', name: '待办' },
    })
    const migrated = await prisma.task.count({ where: { statusId: todo.id } })
    // 原待办 2 个 + 迁移来的 before 个
    expect(migrated).toBe(2 + before)
  })
})
