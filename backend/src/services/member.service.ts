import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import { JOB_DEFAULT_ROLE } from '../lib/permissions'
import type { CreateMemberInput, UpdateMemberInput } from '../schemas/member'

function toMemberDto(m: { id: string; projectId: string; userId: string; role: string; user: { name: string; jobTitle: string; avatarColor: string } }) {
  return {
    id: m.id,
    projectId: m.projectId,
    userId: m.userId,
    role: m.role,
    name: m.user.name,
    jobTitle: m.user.jobTitle,
    avatarColor: m.user.avatarColor,
  }
}

export async function listMembers(projectId: string) {
  const members = await prisma.projectMember.findMany({
    where: { projectId },
    include: { user: true },
    orderBy: { role: 'asc' },
  })
  return { items: members.map(toMemberDto) }
}

export async function addMember(projectId: string, data: CreateMemberInput) {
  const user = await prisma.user.findUnique({ where: { id: data.userId } })
  if (!user) throw new HttpError(404, 'NOT_FOUND', '用户不存在')

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: data.userId } },
  })
  if (existing) throw new HttpError(409, 'CONFLICT', '该用户已是项目成员')

  const role = data.role ?? JOB_DEFAULT_ROLE[user.jobTitle] ?? 'developer'
  const member = await prisma.projectMember.create({
    data: { id: genId('pmb'), projectId, userId: data.userId, role },
    include: { user: true },
  })
  return toMemberDto(member)
}

export async function updateMember(id: string, data: UpdateMemberInput) {
  const existing = await prisma.projectMember.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '成员不存在')

  const member = await prisma.projectMember.update({
    where: { id },
    data: { role: data.role },
    include: { user: true },
  })
  return toMemberDto(member)
}

export async function removeMember(id: string) {
  const existing = await prisma.projectMember.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '成员不存在')

  const project = await prisma.project.findUnique({ where: { id: existing.projectId } })
  if (project?.ownerId === existing.userId) {
    throw new HttpError(400, 'VALIDATION_ERROR', '不能移除项目创建者')
  }

  await prisma.projectMember.delete({ where: { id } })
}
