import type { Bug } from '@prisma/client'
import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { encodeArray } from '../lib/json'
import { toCsv } from '../lib/csv'
import { HttpError } from '../middleware/errorHandler'
import type { CreateBugInput, UpdateBugInput } from '../schemas/tracker'

function toBugDto(b: Bug) {
  return {
    id: b.id,
    projectId: b.projectId,
    title: b.title,
    description: b.description,
    version: b.version,
    severity: b.severity,
    status: b.status,
    createdAt: b.createdAt,
    resolvedAt: b.resolvedAt,
    taskId: b.taskId,
  }
}

export async function listBugs(projectId: string, severity?: string, status?: string, q?: string) {
  const bugs = await prisma.bug.findMany({
    where: {
      projectId,
      ...(severity ? { severity } : {}),
      ...(status ? { status } : {}),
      ...(q ? { title: { contains: q } } : {}),
    },
    orderBy: { createdAt: 'desc' },
  })
  return { items: bugs.map(toBugDto) }
}

export async function createBug(projectId: string, data: CreateBugInput) {
  const bug = await prisma.$transaction(async (tx) => {
    const firstTodo = await tx.taskStatus.findFirstOrThrow({
      where: { projectId, isDone: false },
      orderBy: { order: 'asc' },
    })
    const task = await tx.task.create({
      data: {
        id: genId('tsk'),
        projectId,
        statusId: firstTodo.id,
        title: data.title,
        description: data.description ?? '',
        priority: 'medium',
        labels: encodeArray([]),
      },
    })
    return tx.bug.create({
      data: {
        id: genId('bug'),
        projectId,
        title: data.title,
        description: data.description ?? '',
        version: data.version ?? '',
        severity: data.severity ?? 'normal',
        status: data.status ?? 'open',
        taskId: task.id,
      },
    })
  })
  return toBugDto(bug)
}

export async function updateBug(id: string, data: UpdateBugInput) {
  const existing = await prisma.bug.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Bug 不存在')

  let resolvedAt: Date | null | undefined
  if (data.status !== undefined) {
    resolvedAt = data.status === 'resolved' ? new Date() : null
  }

  const bug = await prisma.bug.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.version !== undefined ? { version: data.version } : {}),
      ...(data.severity !== undefined ? { severity: data.severity } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(resolvedAt !== undefined ? { resolvedAt } : {}),
    },
  })
  return toBugDto(bug)
}

export async function deleteBug(id: string) {
  const existing = await prisma.bug.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Bug 不存在')
  await prisma.bug.delete({ where: { id } })
}

export async function exportBugsCsv(projectId: string) {
  const bugs = await prisma.bug.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' } })
  const rows = bugs.map((b) => ({
    title: b.title,
    severity: b.severity,
    status: b.status,
    version: b.version,
    description: b.description,
  }))
  return toCsv(rows, ['title', 'severity', 'status', 'version', 'description'])
}
