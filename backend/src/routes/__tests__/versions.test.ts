import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('版本 versions', () => {
  it('GET 返回 2 个版本', async () => {
    const res = await request(app).get('/api/projects/prj_1/versions')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(2)
  })

  it('POST 新增版本', async () => {
    const res = await request(app).post('/api/projects/prj_1/versions').send({ name: 'v0.3.0', status: 'active' })

    expect(res.status).toBe(201)
    expect(res.body.name).toBe('v0.3.0')
    expect(res.body.status).toBe('active')
  })

  it('重复版本名返回 409', async () => {
    const res = await request(app).post('/api/projects/prj_1/versions').send({ name: 'v0.2.0' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('PATCH 更新版本状态', async () => {
    const res = await request(app).patch('/api/versions/ver_2').send({ status: 'released', releaseDate: '2026-11-26' })

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('released')
  })

  it('DELETE 删除版本', async () => {
    const res = await request(app).delete('/api/versions/ver_1')

    expect(res.status).toBe(204)
  })
})
