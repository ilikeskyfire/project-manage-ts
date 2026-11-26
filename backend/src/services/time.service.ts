import type { TimeEntry } from '@prisma/client'
import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import type { CreateTimeEntryInput } from '../schemas/content'

function toTimeEntryDto(t: TimeEntry) {
  return { id: t.id, projectId: t.projectId, taskId: t.taskId, date: t.date, hours: t.hours, note: t.note, createdAt: t.createdAt }
}

export async function listTimeEntries(projectId: string) {
  const entries = await prisma.timeEntry.findMany({ where: { projectId }, orderBy: { date: 'desc' } })
  return { items: entries.map(toTimeEntryDto) }
}

export async function createTimeEntry(projectId: string, data: CreateTimeEntryInput) {
  const entry = await prisma.timeEntry.create({
    data: {
      id: genId('tme'),
      projectId,
      taskId: data.taskId ?? null,
      date: new Date(data.date),
      hours: data.hours,
      note: data.note ?? '',
    },
  })
  return toTimeEntryDto(entry)
}

export async function deleteTimeEntry(id: string) {
  const existing = await prisma.timeEntry.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '工时记录不存在')
  await prisma.timeEntry.delete({ where: { id } })
}
