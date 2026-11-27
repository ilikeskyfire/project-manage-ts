import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { requirePermission } from '../middleware/auth'
import { projectByVersion } from '../middleware/resolveProject'
import { updateVersionSchema } from '../schemas/version'
import { PERMISSIONS } from '../lib/permissions'
import * as versionService from '../services/version.service'

export const versionRouter = Router()

versionRouter.patch(
  '/:id',
  validate({ body: updateVersionSchema }),
  requirePermission(PERMISSIONS.VERSION_MANAGE, projectByVersion),
  asyncHandler(async (req, res) => {
    res.json(await versionService.updateVersion(String(req.params.id), req.body))
  }),
)

versionRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.VERSION_MANAGE, projectByVersion),
  asyncHandler(async (req, res) => {
    await versionService.deleteVersion(String(req.params.id))
    res.status(204).end()
  }),
)
