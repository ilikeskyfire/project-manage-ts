import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { updateDevlogSchema } from '../schemas/tracker'
import * as devlogService from '../services/devlog.service'

export const devlogRouter = Router()

devlogRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await devlogService.getDevlog(String(req.params.id)))
  }),
)

devlogRouter.patch(
  '/:id',
  validate({ body: updateDevlogSchema }),
  asyncHandler(async (req, res) => {
    res.json(await devlogService.updateDevlog(String(req.params.id), req.body))
  }),
)

devlogRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await devlogService.deleteDevlog(String(req.params.id))
    res.status(204).end()
  }),
)
