import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { requirePermission } from '../middleware/auth'
import { projectByDoc } from '../middleware/resolveProject'
import { updateDocSchema } from '../schemas/content'
import { PERMISSIONS } from '../lib/permissions'
import * as docService from '../services/doc.service'

export const docRouter = Router()

docRouter.get(
  '/:id',
  requirePermission(PERMISSIONS.PROJECT_VIEW, projectByDoc),
  asyncHandler(async (req, res) => {
    res.json(await docService.getDoc(String(req.params.id)))
  }),
)

docRouter.patch(
  '/:id',
  validate({ body: updateDocSchema }),
  requirePermission(PERMISSIONS.DOC_MANAGE, projectByDoc),
  asyncHandler(async (req, res) => {
    res.json(await docService.updateDoc(String(req.params.id), req.body))
  }),
)

docRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.DOC_MANAGE, projectByDoc),
  asyncHandler(async (req, res) => {
    await docService.deleteDoc(String(req.params.id))
    res.status(204).end()
  }),
)
