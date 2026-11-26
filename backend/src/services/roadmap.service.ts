import type { Milestone, Phase } from '@prisma/client'
import dayjs from 'dayjs'
import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { decodeArray, encodeArray } from '../lib/json'
import { HttpError } from '../middleware/errorHandler'
import type {
  CreateMilestoneInput,
  CreatePhaseInput,
  UpdateMilestoneInput,
  UpdatePhaseInput,
} from '../schemas/roadmap'

type PhaseWithItems = Phase & { items: { id: string; title: string; done: boolean; order: number }[] }

function toPhaseDto(p: PhaseWithItems) {
  return {
    id: p.id,
    projectId: p.projectId,
    name: p.name,
    goalQuestion: p.goalQuestion,
    startDate: p.startDate,
    endDate: p.endDate,
    order: p.order,
    items: p.items.map((i) => ({ id: i.id, title: i.title, done: i.done, order: i.order })),
  }
}

async function calcMilestoneProgress(phaseIds: string[]) {
  const phases = await prisma.phase.findMany({ where: { id: { in: phaseIds } }, include: { items: true } })
  const doneCount = phases.reduce((s, p) => s + p.items.filter((i) => i.done).length, 0)
  const totalCount = phases.reduce((s, p) => s + p.items.length, 0)
  const latestEnd = phases.length ? phases.reduce((max, p) => (p.endDate > max ? p.endDate : max), phases[0].endDate) : null
  return { doneCount, totalCount, latestEnd }
}

function toMilestoneDto(m: Milestone) {
  return {
    id: m.id,
    projectId: m.projectId,
    phaseIds: decodeArray(m.phaseIds),
    title: m.title,
    date: m.date,
    doneAt: m.doneAt,
    doneCount: m.doneCount,
    totalCount: m.totalCount,
    order: m.order,
  }
}

export async function listPhases(projectId: string) {
  const phases = await prisma.phase.findMany({
    where: { projectId },
    include: { items: { orderBy: { order: 'asc' } } },
    orderBy: { startDate: 'asc' },
  })
  return { items: phases.map(toPhaseDto) }
}

function assertDateRange(startDate: string, endDate: string): void {
  if (startDate && endDate && startDate > endDate) {
    throw new HttpError(400, 'VALIDATION_ERROR', '结束日期不能早于开始日期')
  }
}

async function assertNoOverlap(projectId: string, startDate: string, endDate: string, excludeId?: string): Promise<void> {
  const s = dayjs(startDate)
  const e = dayjs(endDate)
  const phases = await prisma.phase.findMany({
    where: { projectId, ...(excludeId ? { id: { not: excludeId } } : {}) },
  })
  const overlap = phases.find((p) => s.isBefore(dayjs(p.endDate)) && e.isAfter(dayjs(p.startDate)))
  if (overlap) {
    throw new HttpError(400, 'VALIDATION_ERROR', `阶段时间与「${overlap.name}」重叠`)
  }
}

export async function createPhase(projectId: string, data: CreatePhaseInput) {
  assertDateRange(data.startDate, data.endDate)
  await assertNoOverlap(projectId, data.startDate, data.endDate)
  const max = await prisma.phase.findFirst({ where: { projectId }, orderBy: { order: 'desc' } })
  const phase = await prisma.phase.create({
    data: {
      id: genId('pha'),
      projectId,
      name: data.name,
      goalQuestion: data.goalQuestion ?? '',
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      order: (max?.order ?? -1) + 1,
      items: { create: (data.items ?? []).map((it, i) => ({ id: genId('phi'), title: it.title, done: it.done, order: i })) },
    },
    include: { items: { orderBy: { order: 'asc' } } },
  })
  return toPhaseDto(phase)
}

export async function updatePhase(id: string, data: UpdatePhaseInput) {
  const existing = await prisma.phase.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '阶段不存在')

  const newStart = data.startDate ?? dayjs(existing.startDate).format('YYYY-MM-DD')
  const newEnd = data.endDate ?? dayjs(existing.endDate).format('YYYY-MM-DD')
  assertDateRange(newStart, newEnd)
  await assertNoOverlap(existing.projectId, newStart, newEnd, id)

  await prisma.$transaction(async (tx) => {
    await tx.phase.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.goalQuestion !== undefined ? { goalQuestion: data.goalQuestion } : {}),
        ...(data.startDate !== undefined ? { startDate: new Date(data.startDate) } : {}),
        ...(data.endDate !== undefined ? { endDate: new Date(data.endDate) } : {}),
      },
    })
    if (data.items !== undefined) {
      await tx.phaseItem.deleteMany({ where: { phaseId: id } })
      for (let i = 0; i < data.items.length; i++) {
        const it = data.items[i]
        await tx.phaseItem.create({ data: { id: genId('phi'), phaseId: id, title: it.title, done: it.done, order: i } })
      }
      const linked = await tx.milestone.findMany({ where: { projectId: existing.projectId } })
      for (const m of linked) {
        const phaseIds = decodeArray(m.phaseIds)
        if (!phaseIds.includes(id)) continue
        const phases = await tx.phase.findMany({ where: { id: { in: phaseIds } }, include: { items: true } })
        const doneCount = phases.reduce((s, p) => s + p.items.filter((i) => i.done).length, 0)
        const totalCount = phases.reduce((s, p) => s + p.items.length, 0)
        await tx.milestone.update({ where: { id: m.id }, data: { doneCount, totalCount } })
      }
    }
  })

  const phase = await prisma.phase.findUniqueOrThrow({ where: { id }, include: { items: { orderBy: { order: 'asc' } } } })
  return toPhaseDto(phase)
}

export async function deletePhase(id: string) {
  const existing = await prisma.phase.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '阶段不存在')
  await prisma.phase.delete({ where: { id } })
}

export async function listMilestones(projectId: string) {
  const milestones = await prisma.milestone.findMany({ where: { projectId }, orderBy: { date: 'asc' } })
  return { items: milestones.map(toMilestoneDto) }
}

export async function createMilestone(projectId: string, data: CreateMilestoneInput) {
  const max = await prisma.milestone.findFirst({ where: { projectId }, orderBy: { order: 'desc' } })

  const { doneCount, totalCount, latestEnd } = await calcMilestoneProgress(data.phaseIds)

  const milestone = await prisma.milestone.create({
    data: {
      id: genId('mls'),
      projectId,
      phaseIds: encodeArray(data.phaseIds),
      title: data.title,
      date: latestEnd ?? new Date(data.date ?? Date.now()),
      doneAt: data.doneAt ? new Date(data.doneAt) : null,
      doneCount,
      totalCount,
      order: (max?.order ?? -1) + 1,
    },
  })
  return toMilestoneDto(milestone)
}

export async function updateMilestone(id: string, data: UpdateMilestoneInput) {
  const existing = await prisma.milestone.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '里程碑不存在')

  let doneCount = data.doneCount
  let totalCount = data.totalCount
  let date = data.date !== undefined ? new Date(data.date) : undefined

  if (data.phaseIds !== undefined) {
    const calc = await calcMilestoneProgress(data.phaseIds)
    doneCount = calc.doneCount
    totalCount = calc.totalCount
    date = calc.latestEnd ?? new Date(data.date ?? existing.date)
  }

  const milestone = await prisma.milestone.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(date !== undefined ? { date } : {}),
      ...(data.doneAt !== undefined ? { doneAt: data.doneAt ? new Date(data.doneAt) : null } : {}),
      ...(data.phaseIds !== undefined ? { phaseIds: encodeArray(data.phaseIds) } : {}),
      ...(doneCount !== undefined ? { doneCount } : {}),
      ...(totalCount !== undefined ? { totalCount } : {}),
    },
  })
  return toMilestoneDto(milestone)
}

export async function deleteMilestone(id: string) {
  const existing = await prisma.milestone.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '里程碑不存在')
  await prisma.milestone.delete({ where: { id } })
}
