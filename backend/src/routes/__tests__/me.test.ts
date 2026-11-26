import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'
import { prisma } from '../../prisma'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('GET /api/me', () => {
  it('返回数据库中唯一的模拟用户', async () => {
    const res = await request(app).get('/api/me')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 'usr_1',
      name: '林深',
      role: '制作人',
      email: 'linshen@devhub.local',
      avatarColor: '#E4552B',
    })
  })

  it('无用户时返回 404', async () => {
    await prisma.user.deleteMany()

    const res = await request(app).get('/api/me')

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})
