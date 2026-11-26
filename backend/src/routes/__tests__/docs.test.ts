import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../app'
import { seedDatabase } from '../../seed'

const app = createApp()

beforeEach(async () => {
  await seedDatabase()
})

describe('文档 docs', () => {
  it('GET 返回 3 篇文档', async () => {
    const res = await request(app).get('/api/projects/prj_1/docs')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(3)
  })

  it('搜索命中', async () => {
    const res = await request(app).get('/api/projects/prj_1/docs?q=接口')

    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(1)
    expect(res.body.items[0].title).toBe('接口文档')
  })

  it('POST 新建文档', async () => {
    const res = await request(app).post('/api/projects/prj_1/docs').send({ title: '新文档' })

    expect(res.status).toBe(201)
    expect(res.body.title).toBe('新文档')
  })

  it('PATCH 更新内容（自动保存）', async () => {
    const res = await request(app).patch('/api/docs/doc_1').send({ content: '# 更新后的内容' })

    expect(res.status).toBe(200)
    expect(res.body.content).toBe('# 更新后的内容')
  })

  it('DELETE 删除文档', async () => {
    const res = await request(app).delete('/api/docs/doc_3')

    expect(res.status).toBe(204)
  })
})
