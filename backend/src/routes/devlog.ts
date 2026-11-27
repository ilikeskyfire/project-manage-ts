import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { requirePermission } from '../middleware/auth'
import { projectByDevlog } from '../middleware/resolveProject'
import { updateDevlogSchema } from '../schemas/tracker'
import { PERMISSIONS } from '../lib/permissions'
import * as devlogService from '../services/devlog.service'

export const devlogRouter = Router()

devlogRouter.get(
  '/:id',
  requirePermission(PERMISSIONS.PROJECT_VIEW, projectByDevlog),
  asyncHandler(async (req, res) => {
    res.json(await devlogService.getDevlog(String(req.params.id)))
  }),
)

devlogRouter.patch(
  '/:id',
  validate({ body: updateDevlogSchema }),
  requirePermission(PERMISSIONS.DEVLOG_MANAGE, projectByDevlog),
  asyncHandler(async (req, res) => {
    res.json(await devlogService.updateDevlog(String(req.params.id), req.body))
  }),
)

devlogRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.DEVLOG_MANAGE, projectByDevlog),
  asyncHandler(async (req, res) => {
    await devlogService.deleteDevlog(String(req.params.id))
    res.status(204).end()
  }),
)
