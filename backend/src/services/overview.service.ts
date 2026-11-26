import dayjs from 'dayjs'
import { prisma } from '../prisma'
import { decodeArray } from '../lib/json'
import { daysUntil, endOfWeek, startOfWeek } from '../lib/date'
import { HttpError } from '../middleware/errorHandler'

export async function getOverview(projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId } })
  if (!project) throw new HttpError(404, 'NOT_FOUND', '项目不存在')

  const now = dayjs()
  const weekStart = startOfWeek(now)
  const weekEnd = endOfWeek(now)

  const [phases, statuses, tasks, bugs, activities, devlogs, timeEntries] = await Promise.all([
    prisma.phase.findMany({ where: { projectId }, include: { items: true }, orderBy: { order: 'asc' } }),
    prisma.taskStatus.findMany({ where: { projectId }, orderBy: { order: 'asc' } }),
    prisma.task.findMany({ where: { projectId } }),
    prisma.bug.findMany({ where: { projectId } }),
    prisma.activity.findMany({ where: { projectId }, orderBy: { at: 'desc' } }),
    prisma.devLog.findMany({ where: { projectId }, orderBy: { date: 'desc' } }),
    prisma.timeEntry.findMany({ where: { projectId } }),
  ])

  // 当前阶段：今天落在区间内，否则下一个未开始，否则最后一个
  const currentPhase =
    phases.find((p) => !dayjs(p.startDate).isAfter(now) && !dayjs(p.endDate).isBefore(now)) ??
    phases.find((p) => dayjs(p.startDate).isAfter(now)) ??
    phases[phases.length - 1]

  const statusById = new Map(statuses.map((s) => [s.id, s]))
  const isDone = (statusId: string) => statusById.get(statusId)?.isDone ?? false

  const openTasks = tasks.filter((t) => !isDone(t.statusId)).length
  const weekDone = tasks.filter(
    (t) => t.completedAt && !dayjs(t.completedAt).isBefore(weekStart) && dayjs(t.completedAt).isBefore(weekEnd),
  ).length
  const openBugs = bugs.filter((b) => b.status === 'open').length
  const weekHours = timeEntries
    .filter((t) => !dayjs(t.date).isBefore(weekStart) && dayjs(t.date).isBefore(weekEnd))
    .reduce((sum, t) => sum + t.hours, 0)

  const runningStatus = statuses.find((s) => s.name === '进行中')
  const runningTasks = tasks
    .filter((t) => t.statusId === runningStatus?.id)
    .sort((a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0))
    .slice(0, 3)
    .map((t) => ({
      id: t.id,
      title: t.title,
      dueDate: t.dueDate,
      labels: decodeArray(t.labels),
      statusName: statusById.get(t.statusId)?.name ?? '',
    }))

  const pendingBugs = bugs
    .filter((b) => b.status === 'open')
    .map((b) => ({ id: b.id, title: b.title, severity: b.severity, version: b.version }))

  const recentActivities = activities.slice(0, 5).map((a) => ({ id: a.id, type: a.type, title: a.title, at: a.at }))

  const dueSoon = tasks
    .filter((t) => t.dueDate && !isDone(t.statusId) && daysUntil(dayjs(t.dueDate), now) >= 0 && daysUntil(dayjs(t.dueDate), now) <= 7)
    .sort((a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0))
    .slice(0, 2)
    .map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate }))

  const latestDevlog = devlogs[0]
    ? { id: devlogs[0].id, title: devlogs[0].title, date: devlogs[0].date, excerpt: devlogs[0].content.slice(0, 80) }
    : null

  return {
    project: {
      id: project.id,
      name: project.name,
      tagline: project.tagline,
      types: decodeArray(project.types),
      stacks: decodeArray(project.stacks),
      platforms: decodeArray(project.platforms),
    },
    currentPhase: currentPhase
      ? {
          id: currentPhase.id,
          name: currentPhase.name,
          goalQuestion: currentPhase.goalQuestion,
          startDate: currentPhase.startDate,
          endDate: currentPhase.endDate,
          daysLeft: daysUntil(dayjs(currentPhase.endDate), now),
          itemsDone: currentPhase.items.filter((i) => i.done).length,
          itemsTotal: currentPhase.items.length,
        }
      : null,
    stats: { openTasks, weekDone, openBugs, weekHours },
    runningTasks,
    pendingBugs,
    recentActivities,
    dueSoon,
    latestDevlog,
  }
}
