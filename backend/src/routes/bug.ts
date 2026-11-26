import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { updateBugSchema } from '../schemas/tracker'
import * as bugService from '../services/bug.service'

export const bugRouter = Router()

bugRouter.patch(
  '/:id',
  validate({ body: updateBugSchema }),
  asyncHandler(async (req, res) => {
    res.json(await bugService.updateBug(String(req.params.id), req.body))
  }),
)

bugRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await bugService.deleteBug(String(req.params.id))
    res.status(204).end()
  }),
)
