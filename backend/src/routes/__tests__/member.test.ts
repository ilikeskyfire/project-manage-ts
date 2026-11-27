import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('成员管理', () => {
  it('GET 返回项目成员列表', async () => {
    const res = await request(app).get('/api/projects/prj_1/members')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(4)
    expect(res.body.items[0].name).toBe('林深')
    expect(res.body.items[0].role).toBe('admin')
  })

  it('管理员添加成员：角色默认由岗位映射', async () => {
    const res = await request(app)
      .post('/api/projects/prj_2/members')
      .set('x-user-id', 'usr_1')
      .send({ userId: 'usr_3' })

    expect(res.status).toBe(201)
    expect(res.body.role).toBe('tester')
    expect(res.body.name).toBe('苏晴')
  })

  it('重复添加成员返回 409', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/members')
      .set('x-user-id', 'usr_1')
      .send({ userId: 'usr_2' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('PATCH 更新成员角色', async () => {
    const res = await request(app)
      .patch('/api/members/pmb_2')
      .set('x-user-id', 'usr_1')
      .send({ role: 'admin' })

    expect(res.status).toBe(200)
    expect(res.body.role).toBe('admin')
  })

  it('DELETE 移除成员', async () => {
    const res = await request(app).delete('/api/members/pmb_4').set('x-user-id', 'usr_1')

    expect(res.status).toBe(204)
    expect(await prisma.projectMember.findUnique({ where: { id: 'pmb_4' } })).toBeNull()
  })

  it('不能移除项目创建者', async () => {
    const res = await request(app).delete('/api/members/pmb_1').set('x-user-id', 'usr_1')

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })
})

describe('权限拦截（403）', () => {
  it('开发人员没有新增阶段权限', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/phases')
      .set('x-user-id', 'usr_2')
      .send({ name: 'x', startDate: '2027-02-01', endDate: '2027-02-10' })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('开发人员没有新增里程碑权限', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/milestones')
      .set('x-user-id', 'usr_2')
      .send({ title: 'x', phaseIds: ['pha_1'] })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('开发人员没有管理成员权限', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/members')
      .set('x-user-id', 'usr_2')
      .send({ userId: 'usr_4' })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('管理员可以新增阶段', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/phases')
      .set('x-user-id', 'usr_1')
      .send({ name: '新阶段', startDate: '2027-02-01', endDate: '2027-02-10' })

    expect(res.status).toBe(201)
  })

  it('测试人员有提交 Bug 权限', async () => {
    const res = await request(app)
      .post('/api/projects/prj_1/bugs')
      .set('x-user-id', 'usr_3')
      .send({ title: '测试提交的 Bug', severity: 'normal' })

    expect(res.status).toBe(201)
  })
})
