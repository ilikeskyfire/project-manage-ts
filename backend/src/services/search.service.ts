import { prisma } from '../prisma'

export async function searchProject(projectId: string, q: string) {
  const [tasks, docs, bugs, devlogs] = await Promise.all([
    prisma.task.findMany({ where: { projectId, title: { contains: q } }, take: 5, select: { id: true, title: true } }),
    prisma.doc.findMany({ where: { projectId, title: { contains: q } }, take: 5, select: { id: true, title: true } }),
    prisma.bug.findMany({ where: { projectId, title: { contains: q } }, take: 5, select: { id: true, title: true } }),
    prisma.devLog.findMany({ where: { projectId, title: { contains: q } }, take: 5, select: { id: true, title: true } }),
  ])

  const groups = [
    { type: 'task', label: '任务', path: 'tasks', items: tasks },
    { type: 'doc', label: '文档', path: 'docs', items: docs },
    { type: 'bug', label: 'Bug', path: 'bugs', items: bugs },
    { type: 'devlog', label: '日志', path: 'devlogs', items: devlogs },
  ].filter((g) => g.items.length > 0)

  return { groups }
}
