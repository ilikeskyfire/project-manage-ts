import type { Project } from '@prisma/client'
import { prisma } from '../prisma'
import { decodeArray, encodeArray } from '../lib/json'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import type { CreateProjectInput, UpdateProjectInput } from '../schemas/project'

const DEFAULT_STATUSES = [
  { name: '待办', color: '#C9C2B8', isDone: false },
  { name: '进行中', color: '#5B8DEF', isDone: false },
  { name: '待测试', color: '#E8A33D', isDone: false },
  { name: '已完成', color: '#4FAE7C', isDone: true },
]

export function toProjectDto(p: Project) {
  return {
    id: p.id,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    logo: p.logo,
    cover: p.cover,
    types: decodeArray(p.types),
    stacks: decodeArray(p.stacks),
    platforms: decodeArray(p.platforms),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }
}

export async function listProjects() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { tasks: { include: { status: true } } },
  })

  const items = projects.map((p) => {
    const done = p.tasks.filter((t) => t.status.isDone).length
    const open = p.tasks.length - done
    return {
      ...toProjectDto(p),
      openTaskCount: open,
      progress: p.tasks.length === 0 ? 0 : Math.round((done / p.tasks.length) * 100),
    }
  })

  const openTaskCount = await prisma.task.count({ where: { status: { isDone: false } } })
  const docCount = await prisma.doc.count()

  return { items, summary: { projectCount: projects.length, openTaskCount, docCount } }
}

export async function getProject(id: string) {
  const p = await prisma.project.findUnique({ where: { id } })
  if (!p) throw new HttpError(404, 'NOT_FOUND', '项目不存在')
  return toProjectDto(p)
}

export async function createProject(data: CreateProjectInput, ownerId: string) {
  const id = genId('prj')
  const project = await prisma.$transaction(async (tx) => {
    const p = await tx.project.create({
      data: {
        id,
        name: data.name,
        tagline: data.tagline,
        description: data.description ?? '',
        logo: data.logo ?? null,
        cover: data.cover,
        types: encodeArray(data.types),
        stacks: encodeArray(data.stacks),
        platforms: encodeArray(data.platforms),
        ownerId,
      },
    })
    for (let i = 0; i < DEFAULT_STATUSES.length; i++) {
      const s = DEFAULT_STATUSES[i]
      await tx.taskStatus.create({
        data: { id: genId('sts'), projectId: id, name: s.name, color: s.color, order: i, isDone: s.isDone },
      })
    }
    await tx.projectMember.create({
      data: { id: genId('pmb'), projectId: id, userId: ownerId, role: 'admin' },
    })
    return p
  })
  return toProjectDto(project)
}

export async function updateProject(id: string, data: UpdateProjectInput) {
  const exists = await prisma.project.findUnique({ where: { id } })
  if (!exists) throw new HttpError(404, 'NOT_FOUND', '项目不存在')

  const p = await prisma.project.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.tagline !== undefined ? { tagline: data.tagline } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.logo !== undefined ? { logo: data.logo ?? null } : {}),
      ...(data.cover !== undefined ? { cover: data.cover } : {}),
      ...(data.types !== undefined ? { types: encodeArray(data.types) } : {}),
      ...(data.stacks !== undefined ? { stacks: encodeArray(data.stacks) } : {}),
      ...(data.platforms !== undefined ? { platforms: encodeArray(data.platforms) } : {}),
    },
  })
  return toProjectDto(p)
}

export async function deleteProject(id: string) {
  const exists = await prisma.project.findUnique({ where: { id } })
  if (!exists) throw new HttpError(404, 'NOT_FOUND', '项目不存在')
  await prisma.project.delete({ where: { id } })
}
