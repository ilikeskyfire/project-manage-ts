import type { Doc } from '@prisma/client'
import { prisma } from '../prisma'
import { genId } from '../lib/id'
import { HttpError } from '../middleware/errorHandler'
import type { CreateDocInput, UpdateDocInput } from '../schemas/content'

function toDocDto(d: Doc) {
  return { id: d.id, projectId: d.projectId, title: d.title, content: d.content, createdAt: d.createdAt, updatedAt: d.updatedAt }
}

export async function listDocs(projectId: string, q?: string) {
  const docs = await prisma.doc.findMany({
    where: { projectId, ...(q ? { title: { contains: q } } : {}) },
    orderBy: { updatedAt: 'desc' },
  })
  return { items: docs.map(toDocDto) }
}

export async function createDoc(projectId: string, data: CreateDocInput) {
  const doc = await prisma.doc.create({
    data: { id: genId('doc'), projectId, title: data.title, content: data.content ?? '' },
  })
  return toDocDto(doc)
}

export async function getDoc(id: string) {
  const doc = await prisma.doc.findUnique({ where: { id } })
  if (!doc) throw new HttpError(404, 'NOT_FOUND', '文档不存在')
  return toDocDto(doc)
}

export async function updateDoc(id: string, data: UpdateDocInput) {
  const existing = await prisma.doc.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '文档不存在')
  const doc = await prisma.doc.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
    },
  })
  return toDocDto(doc)
}

export async function deleteDoc(id: string) {
  const existing = await prisma.doc.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', '文档不存在')
  await prisma.doc.delete({ where: { id } })
}
