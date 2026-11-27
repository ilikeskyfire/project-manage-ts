import type { Request } from 'express'
import { asyncHandler } from './asyncHandler'
import { prisma } from '../prisma'
import { HttpError } from './errorHandler'
import { hasPermission, type Permission } from '../lib/permissions'

/** 从请求头解析当前模拟用户；缺省回落到第一个演示用户（管理员），保证旧调用不 403 */
export function getRequestUserId(req: Request): string {
  const header = req.headers['x-user-id']
  return typeof header === 'string' && header ? header : 'usr_1'
}

/** 校验当前用户在指定项目内的操作权限，无权限返回 403 */
export function requirePermission(
  permission: Permission,
  resolveProjectId: (req: Request) => string | Promise<string>,
) {
  return asyncHandler(async (req, _res, next) => {
    const userId = getRequestUserId(req)
    const projectId = await resolveProjectId(req)
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    })
    if (!hasPermission(member?.role, permission)) {
      throw new HttpError(403, 'FORBIDDEN', '没有权限执行该操作')
    }
    next()
  })
}

/** 常见 projectId 提取器：路径参数 /:projectId */
export const projectIdFromParams = (req: Request): string => String(req.params.projectId ?? req.params.id)
