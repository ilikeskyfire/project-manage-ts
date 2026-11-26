import type { DevLog } from '@prisma/client'
import { prisma } from '../prisma'
import { decodeArray, encodeArray } from '../lib/json'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import type { CreateDevlogInput, UpdateDevlogInput } from '../schemas/tracker'

function toDevlogDto(l: DevLog) {
  return {
    id: l.id,
    projectId: l.projectId,
    title: l.title,
    date: l.date,
    link: l.link,
    cover: l.cover,
    content: l.content,
    relatedIds: decodeArray(l.relatedIds),
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
  }
}

export async function listDevlogs(projectId: string, q?: string) {
  const logs = await prisma.devLog.findMany({
    where: { projectId, ...(q ? { title: { contains: q } } : {}) },
    orderBy: { date: 'desc' },
  })
  return { items: logs.map(toDevlogDto) }
}

export async function createDevlog(projectId: string, data: CreateDevlogInput) {
  const log = await prisma.devLog.create({
    data: {
      id: genId('log'),
      projectId,
      title: data.title,
      date: new Date(data.date),
      link: data.link ?? '',
      cover: data.cover ?? null,
      content: data.content ?? '',
      relatedIds: encodeArray(data.relatedIds ?? []),
    },
  })
  return toDevlogDto(log)
}

export async function getDevlog(id: string) {
  const log = await prisma.devLog.findUnique({ where: { id } })
  if (!log) throw new HttpError(404, 'NOT_FOUND', '日志不存在')
  return toDevlogDto(log)
}

export async function updateDevlog(id: string, data: UpdateDevlogInput) {
  const existing = await prisma.devLog.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '日志不存在')
  const log = await prisma.devLog.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.date !== undefined ? { date: new Date(data.date) } : {}),
      ...(data.link !== undefined ? { link: data.link } : {}),
      ...(data.cover !== undefined ? { cover: data.cover ?? null } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.relatedIds !== undefined ? { relatedIds: encodeArray(data.relatedIds) } : {}),
    },
  })
  return toDevlogDto(log)
}

export async function deleteDevlog(id: string) {
  const existing = await prisma.devLog.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '日志不存在')
  await prisma.devLog.delete({ where: { id } })
}
