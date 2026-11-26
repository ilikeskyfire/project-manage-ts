import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { updateVersionSchema } from '../schemas/version'
import * as versionService from '../services/version.service'

export const versionRouter = Router()

versionRouter.patch(
  '/:id',
  validate({ body: updateVersionSchema }),
  asyncHandler(async (req, res) => {
    res.json(await versionService.updateVersion(String(req.params.id), req.body))
  }),
)

versionRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await versionService.deleteVersion(String(req.params.id))
    res.status(204).end()
  }),
)
