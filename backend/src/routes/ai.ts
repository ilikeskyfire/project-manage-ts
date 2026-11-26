import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { chatWithAi } from '../services/ai.service'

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
  asyncHandler(async (req, res) => {
    const reply = await chatWithAi(req.body.messages)
    res.json({ reply })
  }),
)
