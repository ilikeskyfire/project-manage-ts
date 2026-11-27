import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { getRequestUserId, requirePermission } from '../middleware/auth'
import { projectByBug } from '../middleware/resolveProject'
import { updateBugSchema } from '../schemas/tracker'
import { PERMISSIONS } from '../lib/permissions'
import * as bugService from '../services/bug.service'

export const bugRouter = Router()

bugRouter.get(
  '/:id',
  requirePermission(PERMISSIONS.PROJECT_VIEW, projectByBug),
  asyncHandler(async (req, res) => {
    res.json(await bugService.getBug(String(req.params.id)))
  }),
)

bugRouter.patch(
  '/:id',
  validate({ body: updateBugSchema }),
  requirePermission(PERMISSIONS.BUG_CREATE, projectByBug),
  asyncHandler(async (req, res) => {
    res.json(await bugService.updateBug(String(req.params.id), req.body, getRequestUserId(req)))
  }),
)

bugRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.BUG_CREATE, projectByBug),
  asyncHandler(async (req, res) => {
    await bugService.deleteBug(String(req.params.id))
    res.status(204).end()
  }),
)
