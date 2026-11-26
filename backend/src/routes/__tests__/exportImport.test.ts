import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('项目导出 / 导入', () => {
  it('导出后导入生成新 id 与副本', async () => {
    const exportRes = await request(app).get('/api/projects/prj_1/export')

    expect(exportRes.status).toBe(200)
    expect(exportRes.body.version).toBe(1)
    expect(exportRes.body.project.name).toBe('DevHub 官网改版')

    const importRes = await request(app).post('/api/projects/import').send(exportRes.body)

    expect(importRes.status).toBe(201)
    expect(importRes.body.id).not.toBe('prj_1')
    expect(importRes.body.name).toBe('DevHub 官网改版')
    expect(await prisma.project.count()).toBe(3)
  })

  it('version 不符返回 400', async () => {
    const res = await request(app).post('/api/projects/import').send({ version: 2, project: {} })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })
})
