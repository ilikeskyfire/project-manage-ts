import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import * as timeService from '../services/time.service'

export const timeRouter = Router()

timeRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await timeService.deleteTimeEntry(String(req.params.id))
    res.status(204).end()
  }),
)
