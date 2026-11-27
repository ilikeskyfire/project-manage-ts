import { prisma } from '../prisma'
import { decodeArray, encodeArray } from '../lib/json'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import { toProjectDto } from './project.service'

export interface ExportData {
  version: 1
  project: ReturnType<typeof toProjectDto>
  statuses: { name: string; color: string; order: number; isDone: boolean }[]
  tasks: {
    title: string
    description: string
    priority: string
    labels: string[]
    dueDate: Date | null
    completedAt: Date | null
    statusName: string
    subtasks: { title: string; done: boolean }[]
  }[]
  phases: {
    name: string
    goalQuestion: string
    startDate: Date
    endDate: Date
    order: number
    items: { title: string; done: boolean }[]
  }[]
  milestones: {
    title: string
    date: Date
    doneAt: Date | null
    doneCount: number | null
    totalCount: number | null
    order: number
  }[]
  docs: { title: string; content: string }[]
  devlogs: { title: string; date: Date; link: string; cover: string | null; content: string; relatedIds: string[] }[]
  bugs: { title: string; description: string; version: string; severity: string; status: string; resolvedAt: Date | null }[]
  timeEntries: { date: Date; hours: number; note: string }[]
}

export async function exportProject(projectId: string): Promise<ExportData> {
  const project = await prisma.project.findUnique({ where: { id: projectId } })
  if (!project) throw new HttpError(404, 'NOT_FOUND', '项目不存在')

  const [statuses, tasks, phases, milestones, docs, devlogs, bugs, timeEntries] = await Promise.all([
    prisma.taskStatus.findMany({ where: { projectId }, orderBy: { order: 'asc' } }),
    prisma.task.findMany({ where: { projectId }, include: { subtasks: { orderBy: { order: 'asc' } } } }),
    prisma.phase.findMany({ where: { projectId }, orderBy: { order: 'asc' }, include: { items: { orderBy: { order: 'asc' } } } }),
    prisma.milestone.findMany({ where: { projectId }, orderBy: { order: 'asc' } }),
    prisma.doc.findMany({ where: { projectId } }),
    prisma.devLog.findMany({ where: { projectId } }),
    prisma.bug.findMany({ where: { projectId } }),
    prisma.timeEntry.findMany({ where: { projectId } }),
  ])

  return {
    version: 1,
    project: toProjectDto(project),
    statuses: statuses.map((s) => ({ name: s.name, color: s.color, order: s.order, isDone: s.isDone })),
    tasks: tasks.map((t) => ({
      title: t.title,
      description: t.description,
      priority: t.priority,
      labels: decodeArray(t.labels),
      dueDate: t.dueDate,
      completedAt: t.completedAt,
      statusName: statuses.find((s) => s.id === t.statusId)?.name ?? '',
      subtasks: t.subtasks.map((st) => ({ title: st.title, done: st.done })),
    })),
    phases: phases.map((p) => ({
      name: p.name,
      goalQuestion: p.goalQuestion,
      startDate: p.startDate,
      endDate: p.endDate,
      order: p.order,
      items: p.items.map((it) => ({ title: it.title, done: it.done })),
    })),
    milestones: milestones.map((m) => ({
      title: m.title,
      date: m.date,
      doneAt: m.doneAt,
      doneCount: m.doneCount,
      totalCount: m.totalCount,
      order: m.order,
    })),
    docs: docs.map((d) => ({ title: d.title, content: d.content })),
    devlogs: devlogs.map((l) => ({
      title: l.title,
      date: l.date,
      link: l.link,
      cover: l.cover,
      content: l.content,
      relatedIds: decodeArray(l.relatedIds),
    })),
    bugs: bugs.map((b) => ({
      title: b.title,
      description: b.description,
      version: b.version,
      severity: b.severity,
      status: b.status,
      resolvedAt: b.resolvedAt,
    })),
    timeEntries: timeEntries.map((t) => ({ date: t.date, hours: t.hours, note: t.note })),
  }
}

export async function importProject(data: ExportData, ownerId: string) {
  const newProjectId = genId('prj')

  const project = await prisma.$transaction(async (tx) => {
    const p = await tx.project.create({
      data: {
        id: newProjectId,
        name: data.project.name,
        tagline: data.project.tagline,
        description: data.project.description,
        logo: data.project.logo ?? null,
        cover: data.project.cover,
        types: encodeArray(data.project.types),
        stacks: encodeArray(data.project.stacks),
        platforms: encodeArray(data.project.platforms),
        ownerId,
      },
    })
    await tx.projectMember.create({
      data: { id: genId('pmb'), projectId: newProjectId, userId: ownerId, role: 'admin' },
    })

    const statusIdMap = new Map<string, string>()
    const statuses = data.statuses ?? []
    for (let i = 0; i < statuses.length; i++) {
      const s = statuses[i]
      const newId = genId('sts')
      statusIdMap.set(s.name, newId)
      await tx.taskStatus.create({
        data: { id: newId, projectId: newProjectId, name: s.name, color: s.color, order: s.order ?? i, isDone: s.isDone },
      })
    }

    const fallbackStatusId = statusIdMap.values().next().value as string | undefined

    for (const t of data.tasks ?? []) {
      const newTaskId = genId('tsk')
      await tx.task.create({
        data: {
          id: newTaskId,
          projectId: newProjectId,
          statusId: statusIdMap.get(t.statusName) ?? fallbackStatusId ?? '',
          title: t.title,
          description: t.description,
          priority: t.priority,
          labels: encodeArray(t.labels ?? []),
          dueDate: t.dueDate,
          completedAt: t.completedAt,
          subtasks: {
            create: (t.subtasks ?? []).map((st, i) => ({ id: genId('sub'), title: st.title, done: st.done, order: i })),
          },
        },
      })
    }

    for (const ph of data.phases ?? []) {
      const phaseId = genId('pha')
      await tx.phase.create({
        data: {
          id: phaseId,
          projectId: newProjectId,
          name: ph.name,
          goalQuestion: ph.goalQuestion,
          startDate: ph.startDate,
          endDate: ph.endDate,
          order: ph.order,
          items: { create: (ph.items ?? []).map((it, i) => ({ id: genId('phi'), title: it.title, done: it.done, order: i })) },
        },
      })
    }

    for (const m of data.milestones ?? []) {
      await tx.milestone.create({
        data: {
          id: genId('mls'),
          projectId: newProjectId,
          title: m.title,
          date: m.date,
          doneAt: m.doneAt,
          doneCount: m.doneCount,
          totalCount: m.totalCount,
          order: m.order,
        },
      })
    }

    for (const d of data.docs ?? []) {
      await tx.doc.create({ data: { id: genId('doc'), projectId: newProjectId, title: d.title, content: d.content } })
    }

    for (const l of data.devlogs ?? []) {
      await tx.devLog.create({
        data: {
          id: genId('log'),
          projectId: newProjectId,
          title: l.title,
          date: l.date,
          link: l.link,
          cover: l.cover,
          content: l.content,
          relatedIds: encodeArray(l.relatedIds ?? []),
        },
      })
    }

    for (const b of data.bugs ?? []) {
      await tx.bug.create({
        data: {
          id: genId('bug'),
          projectId: newProjectId,
          title: b.title,
          description: b.description,
          version: b.version,
          severity: b.severity,
          status: b.status,
          resolvedAt: b.resolvedAt,
        },
      })
    }

    for (const t of data.timeEntries ?? []) {
      await tx.timeEntry.create({
        data: { id: genId('tme'), projectId: newProjectId, taskId: null, date: t.date, hours: t.hours, note: t.note },
      })
    }

    return p
  })

  return toProjectDto(project)
}
