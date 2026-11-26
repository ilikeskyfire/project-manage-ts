import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('工时 time-entries', () => {
  it('GET 返回工时记录', async () => {
    const res = await request(app).get('/api/projects/prj_1/time-entries')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(4)
  })

  it('POST 补记一条', async () => {
    const res = await request(app).post('/api/projects/prj_1/time-entries').send({
      date: '2026-11-27',
      hours: 1.5,
      note: '评审',
    })

    expect(res.status).toBe(201)
    expect(res.body.hours).toBe(1.5)
  })

  it('hours 越界返回 400', async () => {
    const res = await request(app).post('/api/projects/prj_1/time-entries').send({
      date: '2026-11-27',
      hours: 25,
    })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('DELETE 删除记录', async () => {
    const res = await request(app).delete('/api/time-entries/tme_1')

    expect(res.status).toBe(204)
  })
})
