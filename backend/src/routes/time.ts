import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { requirePermission } from '../middleware/auth'
import { projectByTimeEntry } from '../middleware/resolveProject'
import { PERMISSIONS } from '../lib/permissions'
import * as timeService from '../services/time.service'

export const timeRouter = Router()

timeRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.TIME_MANAGE, projectByTimeEntry),
  asyncHandler(async (req, res) => {
    await timeService.deleteTimeEntry(String(req.params.id))
    res.status(204).end()
  }),
)
