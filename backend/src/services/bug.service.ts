import type { Bug } from '@prisma/client'
import ExcelJS from 'exceljs'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prisma } from '../prisma'

const __dirname = dirname(fileURLToPath(import.meta.url))
const uploadsDir = resolve(__dirname, '../../uploads')
import { genId } from '../lib/id'
import { encodeArray } from '../lib/json'
import { toCsv } from '../lib/csv'
import { HttpError } from '../middleware/errorHandler'
import { createNotification } from './notification.service'
import { hasPermission, PERMISSIONS } from '../lib/permissions'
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
    assigneeId: b.assigneeId,
    reporterId: b.reporterId,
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

export async function getBug(id: string) {
  const bug = await prisma.bug.findUnique({ where: { id } })
  if (!bug) throw new HttpError(404, 'NOT_FOUND', 'Bug 不存在')
  return toBugDto(bug)
}

export async function createBug(projectId: string, data: CreateBugInput, reporterId?: string) {
  const bug = await prisma.$transaction(async (tx) => {
    const firstTodo = await tx.taskStatus.findFirstOrThrow({
      where: { projectId, isDone: false },
      orderBy: { order: 'asc' },
    })
    const assigneeId =
      data.assigneeId ?? (await tx.projectMember.findFirst({ where: { projectId, role: 'developer' } }))?.userId ?? null
    const task = await tx.task.create({
      data: {
        id: genId('tsk'),
        projectId,
        statusId: firstTodo.id,
        title: data.title,
        description: data.description ?? '',
        priority: 'medium',
        labels: encodeArray([]),
        assigneeId,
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
        assigneeId,
        reporterId: reporterId ?? null,
      },
    })
  })

  if (bug.assigneeId && bug.assigneeId !== bug.reporterId) {
    await createNotification({
      userId: bug.assigneeId,
      actorId: bug.reporterId,
      type: 'bug.assigned',
      title: '新 Bug 待修复',
      content: bug.title,
      link: `/p/${projectId}/bugs`,
    })
  }

  return toBugDto(bug)
}

export async function updateBug(id: string, data: UpdateBugInput, actorId?: string) {
  const existing = await prisma.bug.findUnique({ where: { id } })
  if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Bug 不存在')

  if ((data.status === 'resolved' || data.status === 'in_progress') && actorId) {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: existing.projectId, userId: actorId } },
    })
    if (!hasPermission(member?.role, PERMISSIONS.BUG_VERIFY)) {
      throw new HttpError(403, 'FORBIDDEN', '没有权限验收 Bug')
    }
  }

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
      ...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId } : {}),
      ...(resolvedAt !== undefined ? { resolvedAt } : {}),
    },
  })

  if (bug.assigneeId) {
    if (data.status === 'resolved') {
      await createNotification({ userId: bug.assigneeId, type: 'bug.resolved', title: 'Bug 已解决', content: bug.title, link: `/p/${existing.projectId}/bugs` })
    } else if (data.status === 'in_progress') {
      await createNotification({ userId: bug.assigneeId, type: 'bug.rejected', title: 'Bug 验收不通过', content: bug.title, link: `/p/${existing.projectId}/bugs` })
    }
  }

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

function extractImagePaths(markdown: string): string[] {
  const paths: string[] = []
  const re = /!\[[^\]]*\]\(([^)]+)\)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(markdown)) !== null) {
    paths.push(m[1])
  }
  return paths
}

function stripImages(markdown: string): string {
  return markdown.replace(/!\[[^\]]*\]\([^)]+\)/g, '[图片]')
}

export async function exportBugsExcel(projectId: string): Promise<Buffer> {
  const bugs = await prisma.bug.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' } })

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Bugs')
  sheet.columns = [
    { header: '标题', key: 'title', width: 32 },
    { header: '严重度', key: 'severity', width: 10 },
    { header: '状态', key: 'status', width: 12 },
    { header: '版本', key: 'version', width: 12 },
    { header: '描述', key: 'description', width: 60 },
  ]
  sheet.getRow(1).font = { bold: true }

  for (const b of bugs) {
    const row = sheet.addRow({
      title: b.title,
      severity: b.severity,
      status: b.status,
      version: b.version,
      description: stripImages(b.description),
    })
    row.alignment = { vertical: 'top', wrapText: true }

    const paths = extractImagePaths(b.description)
    if (paths.length > 0) {
      row.height = 130
    }
    let idx = 0
    for (const p of paths) {
      if (!p.startsWith('/uploads/')) continue
      const filename = p.slice('/uploads/'.length)
      const filePath = resolve(uploadsDir, filename)
      if (!existsSync(filePath)) continue
      const raw = extname(filename).slice(1).toLowerCase()
      if (!['png', 'jpg', 'jpeg', 'gif'].includes(raw)) continue
      const ext = (raw === 'jpg' ? 'jpeg' : raw) as 'png' | 'jpeg' | 'gif'
      const base64 = readFileSync(filePath).toString('base64')
      const imageId = workbook.addImage({ base64, extension: ext })
      sheet.addImage(imageId, {
        tl: { col: 4, row: row.number - 1 + idx },
        ext: { width: 100, height: 100 },
        editAs: 'oneCell',
      })
      idx++
    }
  }

  const buf = await workbook.xlsx.writeBuffer()
  return Buffer.from(buf)
}
