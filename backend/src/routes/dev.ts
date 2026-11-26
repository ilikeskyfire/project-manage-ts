import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { env } from '../env'
import { seedDatabase } from '../seed'
import { HttpError } from '../middleware/errorHandler'

export const devRouter = Router()

// 重置演示数据（仅开发环境）
devRouter.post(
  '/reset',
  asyncHandler(async (_req, res) => {
    if (env.nodeEnv === 'production') {
      throw new HttpError(404, 'NOT_FOUND', '接口不存在')
    }
    await seedDatabase()
    res.status(204).end()
  }),
)
