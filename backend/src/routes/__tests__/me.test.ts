import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('GET /api/me', () => {
  it('未带身份时返回默认用户（林深·项目经理）', async () => {
    const res = await request(app).get('/api/me')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 'usr_1',
      name: '林深',
      jobTitle: '项目经理',
      email: 'linshen@devhub.local',
      avatarColor: '#E4552B',
    })
  })

  it('通过 x-user-id 切换身份', async () => {
    const res = await request(app).get('/api/me').set('x-user-id', 'usr_3')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 'usr_3',
      name: '苏晴',
      jobTitle: '测试人员',
      email: 'suqing@devhub.local',
      avatarColor: '#4FAE7C',
    })
  })

  it('切换到一个不存在的用户返回 404', async () => {
    const res = await request(app).get('/api/me').set('x-user-id', 'usr_999')

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })

  it('返回全部用户列表用于切换', async () => {
    const res = await request(app).get('/api/me/users')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(4)
    expect(res.body.items[0].id).toBe('usr_1')
  })
})
