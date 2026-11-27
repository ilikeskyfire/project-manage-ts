import { Router } from 'express'
import { z } from 'zod'
import { validate } from '../middleware/validate'
import { HttpError } from '../middleware/errorHandler'
import { streamChatWithAi } from '../services/ai.service'

const chatSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(['system', 'user', 'assistant']),
          content: z.string().min(1),
        }),
      )
      .min(1),
  })
  .strict()

export const aiRouter = Router()

aiRouter.post(
  '/chat',
  validate({ body: chatSchema }),
  async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()

    try {
      for await (const delta of streamChatWithAi(req.body.messages)) {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`)
      }
      res.write('data: [DONE]\n\n')
      res.end()
    } catch (e) {
      const message = e instanceof HttpError ? e.message : 'AI 调用失败'
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`)
      res.end()
    }
  },
)
