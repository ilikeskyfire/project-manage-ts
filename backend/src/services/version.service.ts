import type { Version } from '@prisma/client'
import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import type { CreateVersionInput, UpdateVersionInput } from '../schemas/version'

function toVersionDto(v: Version) {
  return {
    id: v.id,
    projectId: v.projectId,
    name: v.name,
    releaseDate: v.releaseDate,
    status: v.status,
    createdAt: v.createdAt,
  }
}

export async function listVersions(projectId: string) {
  const versions = await prisma.version.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' } })
  return { items: versions.map(toVersionDto) }
}

export async function createVersion(projectId: string, data: CreateVersionInput) {
  const exists = await prisma.version.findFirst({ where: { projectId, name: data.name } })
  if (exists) throw new HttpError(409, 'CONFLICT', '版本名已存在')

  const version = await prisma.version.create({
    data: {
      id: genId('ver'),
      projectId,
      name: data.name,
      releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
      status: data.status ?? 'active',
    },
  })
  return toVersionDto(version)
}

export async function updateVersion(id: string, data: UpdateVersionInput) {
  const existing = await prisma.version.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '版本不存在')

  if (data.name !== undefined && data.name !== existing.name) {
    const dup = await prisma.version.findFirst({ where: { projectId: existing.projectId, name: data.name } })
    if (dup) throw new HttpError(409, 'CONFLICT', '版本名已存在')
  }

  const version = await prisma.version.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.releaseDate !== undefined ? { releaseDate: data.releaseDate ? new Date(data.releaseDate) : null } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
    },
  })
  return toVersionDto(version)
}

export async function deleteVersion(id: string) {
  const existing = await prisma.version.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '版本不存在')
  await prisma.version.delete({ where: { id } })
}
