import { Router } from 'express'
import type { Request } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { requirePermission } from '../middleware/auth'
import { updateMemberSchema } from '../schemas/member'
import { PERMISSIONS } from '../lib/permissions'
import { prisma } from '../prisma'
import * as memberService from '../services/member.service'

export const memberRouter = Router()

const memberProjectId = async (req: Request): Promise<string> => {
  const m = await prisma.projectMember.findUnique({ where: { id: String(req.params.id) } })
  return m?.projectId ?? ''
}

memberRouter.patch(
  '/:id',
  validate({ body: updateMemberSchema }),
  requirePermission(PERMISSIONS.MEMBER_MANAGE, memberProjectId),
  asyncHandler(async (req, res) => {
    res.json(await memberService.updateMember(String(req.params.id), req.body))
  }),
)

memberRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.MEMBER_MANAGE, memberProjectId),
  asyncHandler(async (req, res) => {
    await memberService.removeMember(String(req.params.id))
    res.status(204).end()
  }),
)
