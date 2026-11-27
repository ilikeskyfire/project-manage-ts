import type { Request } from 'express'
import { prisma } from '../prisma'

export async function projectByPhase(req: Request): Promise<string> {
  const p = await prisma.phase.findUnique({ where: { id: String(req.params.id) } })
  return p?.projectId ?? ''
}
export async function projectByMilestone(req: Request): Promise<string> {
  const m = await prisma.milestone.findUnique({ where: { id: String(req.params.id) } })
  return m?.projectId ?? ''
}
export async function projectByTask(req: Request): Promise<string> {
  const t = await prisma.task.findUnique({ where: { id: String(req.params.id) } })
  return t?.projectId ?? ''
}
export async function projectByStatus(req: Request): Promise<string> {
  const s = await prisma.taskStatus.findUnique({ where: { id: String(req.params.id) } })
  return s?.projectId ?? ''
}
export async function projectByBug(req: Request): Promise<string> {
  const b = await prisma.bug.findUnique({ where: { id: String(req.params.id) } })
  return b?.projectId ?? ''
}
export async function projectByDoc(req: Request): Promise<string> {
  const d = await prisma.doc.findUnique({ where: { id: String(req.params.id) } })
  return d?.projectId ?? ''
}
export async function projectByTimeEntry(req: Request): Promise<string> {
  const t = await prisma.timeEntry.findUnique({ where: { id: String(req.params.id) } })
  return t?.projectId ?? ''
}
export async function projectByDevlog(req: Request): Promise<string> {
  const l = await prisma.devLog.findUnique({ where: { id: String(req.params.id) } })
  return l?.projectId ?? ''
}
export async function projectByVersion(req: Request): Promise<string> {
  const v = await prisma.version.findUnique({ where: { id: String(req.params.id) } })
  return v?.projectId ?? ''
}
