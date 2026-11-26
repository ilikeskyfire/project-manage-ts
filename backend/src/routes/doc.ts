import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { updateDocSchema } from '../schemas/content'
import * as docService from '../services/doc.service'

export const docRouter = Router()

docRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await docService.getDoc(String(req.params.id)))
  }),
)

docRouter.patch(
  '/:id',
  validate({ body: updateDocSchema }),
  asyncHandler(async (req, res) => {
    res.json(await docService.updateDoc(String(req.params.id), req.body))
  }),
)

docRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await docService.deleteDoc(String(req.params.id))
    res.status(204).end()
  }),
)
