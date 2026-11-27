import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { requirePermission } from '../middleware/auth'
import { projectByMilestone, projectByPhase } from '../middleware/resolveProject'
import { updateMilestoneSchema, updatePhaseSchema } from '../schemas/roadmap'
import { PERMISSIONS } from '../lib/permissions'
import * as roadmapService from '../services/roadmap.service'

export const phasesRouter = Router()

phasesRouter.patch(
  '/:id',
  validate({ body: updatePhaseSchema }),
  requirePermission(PERMISSIONS.PHASE_MANAGE, projectByPhase),
  asyncHandler(async (req, res) => {
    res.json(await roadmapService.updatePhase(String(req.params.id), req.body))
  }),
)

phasesRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.PHASE_MANAGE, projectByPhase),
  asyncHandler(async (req, res) => {
    await roadmapService.deletePhase(String(req.params.id))
    res.status(204).end()
  }),
)

export const milestonesRouter = Router()

milestonesRouter.patch(
  '/:id',
  validate({ body: updateMilestoneSchema }),
  requirePermission(PERMISSIONS.MILESTONE_MANAGE, projectByMilestone),
  asyncHandler(async (req, res) => {
    res.json(await roadmapService.updateMilestone(String(req.params.id), req.body))
  }),
)

milestonesRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.MILESTONE_MANAGE, projectByMilestone),
  asyncHandler(async (req, res) => {
    await roadmapService.deleteMilestone(String(req.params.id))
    res.status(204).end()
  }),
)
