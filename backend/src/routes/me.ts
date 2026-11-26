import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { prisma } from '../prisma'
import { HttpError } from '../middleware/errorHandler'

export const meRouter = Router()

meRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const user = await prisma.user.findFirst()
    if (!user) {
      throw new HttpError(404, 'NOT_FOUND', '未找到用户')
    }
    res.json({
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      avatarColor: user.avatarColor,
    })
  }),
)
