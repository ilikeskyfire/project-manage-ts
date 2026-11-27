import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('POST /api/dev/reset', () => {
  it('重置后清空额外数据并恢复到种子状态', async () => {
    await prisma.project.create({
      data: {
        id: 'prj_extra',
        name: '额外项目',
        tagline: '',
        description: '',
        cover: 'gradient-1',
        types: '["web"]',
        stacks: '["react"]',
        platforms: '["web"]',
        ownerId: 'usr_1',
      },
    })

    const res = await request(app).post('/api/dev/reset')

    expect(res.status).toBe(204)
    expect(await prisma.project.count()).toBe(2)
    expect(await prisma.project.findUnique({ where: { id: 'prj_extra' } })).toBeNull()
    expect(await prisma.user.findUnique({ where: { id: 'usr_1' } })).not.toBeNull()
  })
})
