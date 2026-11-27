import type { Task } from '@prisma/client'
import { prisma } from '../prisma'
import { decodeArray, encodeArray } from '../lib/json'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import { createNotification } from './notification.service'
import type { CreateStatusInput, CreateTaskInput, UpdateStatusInput, UpdateTaskInput } from '../schemas/task'

type TaskWithSubtasks = Task & { subtasks: { id: string; title: string; done: boolean; order: number }[] }

function toTaskDto(t: TaskWithSubtasks) {
  return {
    id: t.id,
    projectId: t.projectId,
    statusId: t.statusId,
    title: t.title,
    description: t.description,
    priority: t.priority,
    labels: decodeArray(t.labels),
    dueDate: t.dueDate,
    assigneeId: t.assigneeId,
    completedAt: t.completedAt,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    subtasks: t.subtasks.map((s) => ({ id: s.id, title: s.title, done: s.done, order: s.order })),
  }
}

function toStatusDto(s: { id: string; projectId: string; name: string; color: string; order: number; isDone: boolean }) {
  return { id: s.id, projectId: s.projectId, name: s.name, color: s.color, order: s.order, isDone: s.isDone }
}

export async function listTasks(projectId: string) {
  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: { subtasks: { orderBy: { order: 'asc' } } },
    orderBy: { createdAt: 'asc' },
  })
  return { items: tasks.map(toTaskDto) }
}

export async function createTask(projectId: string, data: CreateTaskInput) {
  const statusId =
    data.statusId ??
    (
      await prisma.taskStatus.findFirstOrThrow({
        where: { projectId },
        orderBy: { order: 'asc' },
      })
    ).id

  const task = await prisma.$transaction(async (tx) => {
    const created = await tx.task.create({
      data: {
        id: genId('tsk'),
        projectId,
        statusId,
        title: data.title,
        description: data.description ?? '',
        priority: data.priority ?? 'medium',
        labels: encodeArray(data.labels ?? []),
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        assigneeId: data.assigneeId ?? null,
        subtasks: {
          create: (data.subtasks ?? []).map((s, i) => ({ id: genId('sub'), title: s.title, done: s.done, order: i })),
        },
      },
    })
    return tx.task.findUniqueOrThrow({ where: { id: created.id }, include: { subtasks: { orderBy: { order: 'asc' } } } })
  })

  return toTaskDto(task)
}

export async function getTask(id: string) {
  const task = await prisma.task.findUnique({ where: { id }, include: { subtasks: { orderBy: { order: 'asc' } } } })
  if (!task) throw new HttpError(404, 'NOT_FOUND', '任务不存在')
  return toTaskDto(task)
}

export async function updateTask(id: string, data: UpdateTaskInput) {
  const existing = await prisma.task.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '任务不存在')

  let notifyReporterId: string | null = null
  let bugTitle = ''

  await prisma.$transaction(async (tx) => {
    let completedAt: Date | null | undefined
    let isDone: boolean | undefined
    if (data.statusId !== undefined) {
      const status = await tx.taskStatus.findUnique({ where: { id: data.statusId } })
      if (!status) throw new HttpError(404, 'NOT_FOUND', '状态列不存在')
      isDone = status.isDone
      completedAt = status.isDone ? new Date() : null
    }

    await tx.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.statusId !== undefined ? { statusId: data.statusId } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.labels !== undefined ? { labels: encodeArray(data.labels) } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate ? new Date(data.dueDate) : null } : {}),
        ...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId } : {}),
        ...(completedAt !== undefined ? { completedAt } : {}),
      },
    })

    if (isDone) {
      const linkedBug = await tx.bug.findUnique({ where: { taskId: id } })
      if (linkedBug) {
        await tx.bug.update({ where: { id: linkedBug.id }, data: { status: 'pending_accept' } })
        notifyReporterId = linkedBug.reporterId
        bugTitle = linkedBug.title
      }
    }

    if (data.subtasks !== undefined) {
      await tx.subTask.deleteMany({ where: { taskId: id } })
      for (let i = 0; i < data.subtasks.length; i++) {
        const s = data.subtasks[i]
        await tx.subTask.create({ data: { id: genId('sub'), taskId: id, title: s.title, done: s.done, order: i } })
      }
    }
  })

  if (notifyReporterId) {
    await createNotification({
      userId: notifyReporterId,
      type: 'bug.pending_accept',
      title: 'Bug 待验收',
      content: bugTitle,
      link: `/p/${existing.projectId}/bugs`,
    })
  }

  return getTask(id)
}

export async function deleteTask(id: string) {
  const existing = await prisma.task.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '任务不存在')
  await prisma.task.delete({ where: { id } })
}

export async function listStatuses(projectId: string) {
  const statuses = await prisma.taskStatus.findMany({ where: { projectId }, orderBy: { order: 'asc' } })
  return { items: statuses.map(toStatusDto) }
}

export async function createStatus(projectId: string, data: CreateStatusInput) {
  const max = await prisma.taskStatus.findFirst({ where: { projectId }, orderBy: { order: 'desc' } })
  const status = await prisma.taskStatus.create({
    data: {
      id: genId('sts'),
      projectId,
      name: data.name,
      color: data.color,
      order: (max?.order ?? -1) + 1,
      isDone: false,
    },
  })
  return toStatusDto(status)
}

export async function updateStatus(id: string, data: UpdateStatusInput) {
  const existing = await prisma.taskStatus.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '状态列不存在')
  const status = await prisma.taskStatus.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.color !== undefined ? { color: data.color } : {}),
      ...(data.order !== undefined ? { order: data.order } : {}),
    },
  })
  return toStatusDto(status)
}

export async function deleteStatus(id: string) {
  const existing = await prisma.taskStatus.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '状态列不存在')

  await prisma.$transaction(async (tx) => {
    const target = await tx.taskStatus.findFirst({
      where: { projectId: existing.projectId, isDone: false, id: { not: id } },
      orderBy: { order: 'asc' },
    })
    if (!target) throw new HttpError(400, 'VALIDATION_ERROR', '没有可迁移的目标状态列')

    await tx.task.updateMany({ where: { statusId: id }, data: { statusId: target.id, completedAt: null } })
    await tx.taskStatus.delete({ where: { id } })
  })
}
