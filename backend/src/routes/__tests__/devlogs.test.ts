import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('开发日志 devlogs', () => {
  it('GET 返回 2 篇日志', async () => {
    const res = await request(app).get('/api/projects/prj_1/devlogs')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(2)
  })

  it('POST 新建日志', async () => {
    const res = await request(app).post('/api/projects/prj_1/devlogs').send({
      title: '第 5 期',
      date: '2026-11-26',
      content: '# 本期进展',
    })

    expect(res.status).toBe(201)
    expect(res.body.title).toBe('第 5 期')
  })

  it('PATCH 更新日志', async () => {
    const res = await request(app).patch('/api/devlogs/log_1').send({ link: 'https://new.link' })

    expect(res.status).toBe(200)
    expect(res.body.link).toBe('https://new.link')
  })

  it('DELETE 删除日志', async () => {
    const res = await request(app).delete('/api/devlogs/log_2')

    expect(res.status).toBe(204)
  })
})
