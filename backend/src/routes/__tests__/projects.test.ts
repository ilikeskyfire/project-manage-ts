import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('GET /api/projects', () => {
  it('返回项目列表与统计摘要', async () => {
    const res = await request(app).get('/api/projects')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(2)
    expect(res.body.summary).toEqual({ projectCount: 2, openTaskCount: 6, docCount: 3 })

    const first = res.body.items.find((p: { id: string }) => p.id === 'prj_1')
    expect(first.types).toEqual(['web'])
    expect(first.openTaskCount).toBe(6)
  })
})

describe('POST /api/projects', () => {
  it('创建成功并生成 4 个默认状态列', async () => {
    const res = await request(app).post('/api/projects').send({
      name: '测试项目',
      tagline: '一句话定位',
      description: '',
      cover: 'gradient-1',
      types: ['web'],
      stacks: ['react'],
      platforms: ['web'],
    })

    expect(res.status).toBe(201)
    expect(res.body.name).toBe('测试项目')
    expect(res.body.types).toEqual(['web'])

    const statuses = await prisma.taskStatus.findMany({
      where: { projectId: res.body.id },
      orderBy: { order: 'asc' },
    })
    expect(statuses).toHaveLength(4)
    expect(statuses.map((s) => s.name)).toEqual(['待办', '进行中', '待测试', '已完成'])
  })

  it('缺少必填字段返回 400', async () => {
    const res = await request(app).post('/api/projects').send({ name: 'x' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    expect(res.body.error.details).toBeDefined()
  })
})

describe('GET /api/projects/:id', () => {
  it('返回项目详情', async () => {
    const res = await request(app).get('/api/projects/prj_1')

    expect(res.status).toBe(200)
    expect(res.body.name).toBe('DevHub 官网改版')
    expect(res.body.stacks).toEqual(['react', 'node'])
  })

  it('不存在返回 404', async () => {
    const res = await request(app).get('/api/projects/not-exist')

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})

describe('PATCH /api/projects/:id', () => {
  it('部分更新且未传字段保留', async () => {
    const res = await request(app).patch('/api/projects/prj_1').send({ name: '改名了' })

    expect(res.status).toBe(200)
    expect(res.body.name).toBe('改名了')
    expect(res.body.tagline).toBe('让团队每天少开一个会')
  })
})

describe('DELETE /api/projects/:id', () => {
  it('级联删除子资源', async () => {
    const res = await request(app).delete('/api/projects/prj_1')

    expect(res.status).toBe(204)
    expect(await prisma.project.findUnique({ where: { id: 'prj_1' } })).toBeNull()
    expect(await prisma.task.count({ where: { projectId: 'prj_1' } })).toBe(0)
    expect(await prisma.taskStatus.count({ where: { projectId: 'prj_1' } })).toBe(0)
  })
})
