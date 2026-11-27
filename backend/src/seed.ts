import { prisma } from './prisma'
import { readFixtures } from './lib/fixtures'
import { encodeArray } from './lib/json'
import { toDate } from './lib/date'

/** 清空全部业务表（按外键依赖顺序） */
export async function clearDatabase(): Promise<void> {
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.subTask.deleteMany(),
    prisma.phaseItem.deleteMany(),
    prisma.timeEntry.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.bug.deleteMany(),
    prisma.devLog.deleteMany(),
    prisma.doc.deleteMany(),
    prisma.milestone.deleteMany(),
    prisma.phase.deleteMany(),
    prisma.task.deleteMany(),
    prisma.projectMember.deleteMany(),
    prisma.taskStatus.deleteMany(),
    prisma.version.deleteMany(),
    prisma.project.deleteMany(),
    prisma.user.deleteMany(),
  ])
}

/** 用黄金测试数据重建数据库（测试与「重置演示数据」共用） */
export async function seedDatabase(): Promise<void> {
  const f = readFixtures()

  await clearDatabase()

  for (const u of f.users) {
    await prisma.user.create({
      data: {
        id: u.id,
        name: u.name,
        jobTitle: u.jobTitle,
        email: u.email,
        avatarColor: u.avatarColor,
      },
    })
  }

  for (const p of f.projects) {
    await prisma.project.create({
      data: {
        id: p.id,
        name: p.name,
        tagline: p.tagline,
        description: p.description,
        logo: p.logo,
        cover: p.cover,
        types: encodeArray(p.types),
        stacks: encodeArray(p.stacks),
        platforms: encodeArray(p.platforms),
        ownerId: p.ownerId,
        createdAt: new Date(p.createdAt),
        updatedAt: new Date(p.updatedAt),
      },
    })
  }

  for (const m of f.projectMembers) {
    await prisma.projectMember.create({
      data: {
        id: m.id,
        projectId: m.projectId,
        userId: m.userId,
        role: m.role,
      },
    })
  }

  for (const s of f.taskStatuses) {
    await prisma.taskStatus.create({
      data: {
        id: s.id,
        projectId: s.projectId,
        name: s.name,
        color: s.color,
        order: s.order,
        isDone: s.isDone,
      },
    })
  }

  for (const t of f.tasks) {
    await prisma.task.create({
      data: {
        id: t.id,
        projectId: t.projectId,
        statusId: t.statusId,
        title: t.title,
        description: t.description,
        priority: t.priority,
        labels: encodeArray(t.labels),
        dueDate: toDate(t.dueDate),
        completedAt: toDate(t.completedAt),
        createdAt: new Date(t.createdAt),
        updatedAt: new Date(t.updatedAt),
        subtasks: {
          create: t.subtasks.map((s, i) => ({ id: s.id, title: s.title, done: s.done, order: i })),
        },
      },
    })
  }

  for (const p of f.phases) {
    await prisma.phase.create({
      data: {
        id: p.id,
        projectId: p.projectId,
        name: p.name,
        goalQuestion: p.goalQuestion,
        startDate: toDate(p.startDate)!,
        endDate: toDate(p.endDate)!,
        order: p.order,
        items: {
          create: p.items.map((it, i) => ({ id: it.id, title: it.title, done: it.done, order: i })),
        },
      },
    })
  }

  for (const m of f.milestones) {
    const phases = await prisma.phase.findMany({ where: { id: { in: m.phases } }, include: { items: true } })
    const doneCount = phases.reduce((s, p) => s + p.items.filter((i) => i.done).length, 0)
    const totalCount = phases.reduce((s, p) => s + p.items.length, 0)
    const latestEnd = phases.length
      ? phases.reduce((max, p) => (p.endDate > max ? p.endDate : max), phases[0].endDate)
      : toDate(m.date)!

    await prisma.milestone.create({
      data: {
        id: m.id,
        projectId: m.projectId,
        phaseIds: encodeArray(m.phases),
        title: m.title,
        date: latestEnd,
        doneAt: toDate(m.doneAt),
        doneCount,
        totalCount,
        order: m.order,
      },
    })
  }

  for (const d of f.docs) {
    await prisma.doc.create({
      data: {
        id: d.id,
        projectId: d.projectId,
        title: d.title,
        content: d.content,
        createdAt: new Date(d.createdAt),
        updatedAt: new Date(d.updatedAt),
      },
    })
  }

  for (const l of f.devlogs) {
    await prisma.devLog.create({
      data: {
        id: l.id,
        projectId: l.projectId,
        title: l.title,
        date: toDate(l.date)!,
        link: l.link,
        cover: l.cover,
        content: l.content,
        relatedIds: encodeArray(l.relatedIds),
        createdAt: new Date(l.createdAt),
        updatedAt: new Date(l.updatedAt),
      },
    })
  }

  for (const b of f.bugs) {
    await prisma.bug.create({
      data: {
        id: b.id,
        projectId: b.projectId,
        title: b.title,
        description: b.description,
        version: b.version,
        severity: b.severity,
        status: b.status,
        createdAt: new Date(b.createdAt),
        resolvedAt: toDate(b.resolvedAt),
      },
    })
  }

  for (const t of f.timeEntries) {
    await prisma.timeEntry.create({
      data: {
        id: t.id,
        projectId: t.projectId,
        taskId: t.taskId,
        date: toDate(t.date)!,
        hours: t.hours,
        note: t.note,
        createdAt: new Date(t.createdAt),
      },
    })
  }

  for (const a of f.activities) {
    await prisma.activity.create({
      data: {
        id: a.id,
        projectId: a.projectId,
        type: a.type,
        title: a.title,
        at: new Date(a.at),
      },
    })
  }

  for (const v of f.versions) {
    await prisma.version.create({
      data: {
        id: v.id,
        projectId: v.projectId,
        name: v.name,
        releaseDate: v.releaseDate ? new Date(v.releaseDate) : null,
        status: v.status,
      },
    })
  }
}
