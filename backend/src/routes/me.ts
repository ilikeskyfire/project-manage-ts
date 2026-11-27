import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { prisma } from '../prisma'
import { HttpError } from '../middleware/errorHandler'
import { getRequestUserId } from '../middleware/auth'

export const meRouter = Router()

meRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = getRequestUserId(req)
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new HttpError(404, 'NOT_FOUND', '未找到用户')
    }
    res.json({
      id: user.id,
      name: user.name,
      jobTitle: user.jobTitle,
      email: user.email,
      avatarColor: user.avatarColor,
    })
  }),
)

meRouter.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } })
    res.json({
      items: users.map((u) => ({ id: u.id, name: u.name, jobTitle: u.jobTitle, avatarColor: u.avatarColor })),
    })
  }),
)
