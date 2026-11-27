import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { getRequestUserId, projectIdFromParams, requirePermission } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { PERMISSIONS } from '../lib/permissions'
import { createMemberSchema } from '../schemas/member'
import * as memberService from '../services/member.service'
import { createProjectSchema, importProjectSchema, updateProjectSchema } from '../schemas/project'
import { createStatusSchema, createTaskSchema } from '../schemas/task'
import { createMilestoneSchema, createPhaseSchema } from '../schemas/roadmap'
import * as roadmapService from '../services/roadmap.service'
import { createDocSchema, createTimeEntrySchema } from '../schemas/content'
import * as docService from '../services/doc.service'
import * as timeService from '../services/time.service'
import { createBugSchema, createDevlogSchema } from '../schemas/tracker'
import * as bugService from '../services/bug.service'
import * as devlogService from '../services/devlog.service'
import { createVersionSchema } from '../schemas/version'
import * as versionService from '../services/version.service'
import * as projectService from '../services/project.service'
import * as backupService from '../services/backup.service'
import * as taskService from '../services/task.service'
import { getOverview } from '../services/overview.service'
import { searchProject } from '../services/search.service'

export const projectsRouter = Router()

projectsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await projectService.listProjects())
  }),
)

projectsRouter.post(
  '/',
  validate({ body: createProjectSchema }),
  asyncHandler(async (req, res) => {
    const project = await projectService.createProject(req.body, getRequestUserId(req))
    res.status(201).json(project)
  }),
)

// 注意：/import 必须在 /:id 之前注册，避免被当作项目 id
projectsRouter.post(
  '/import',
  validate({ body: importProjectSchema }),
  asyncHandler(async (req, res) => {
    const project = await backupService.importProject(req.body as backupService.ExportData, getRequestUserId(req))
    res.status(201).json(project)
  }),
)

projectsRouter.get(
  '/:id/overview',
  asyncHandler(async (req, res) => {
    res.json(await getOverview(String(req.params.id)))
  }),
)

projectsRouter.get(
  '/:id/search',
  requirePermission(PERMISSIONS.PROJECT_VIEW, projectIdFromParams),
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
    res.json(await searchProject(String(req.params.id), q))
  }),
)

projectsRouter.get(
  '/:id/tasks',
  asyncHandler(async (req, res) => {
    res.json(await taskService.listTasks(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/tasks',
  validate({ body: createTaskSchema }),
  requirePermission(PERMISSIONS.TASK_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    const task = await taskService.createTask(String(req.params.id), req.body)
    res.status(201).json(task)
  }),
)

projectsRouter.get(
  '/:id/task-statuses',
  asyncHandler(async (req, res) => {
    res.json(await taskService.listStatuses(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/task-statuses',
  validate({ body: createStatusSchema }),
  asyncHandler(async (req, res) => {
    const status = await taskService.createStatus(String(req.params.id), req.body)
    res.status(201).json(status)
  }),
)

projectsRouter.get(
  '/:id/members',
  asyncHandler(async (req, res) => {
    res.json(await memberService.listMembers(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/members',
  validate({ body: createMemberSchema }),
  requirePermission(PERMISSIONS.MEMBER_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    res.status(201).json(await memberService.addMember(String(req.params.id), req.body))
  }),
)

projectsRouter.get(
  '/:id/phases',
  asyncHandler(async (req, res) => {
    res.json(await roadmapService.listPhases(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/phases',
  validate({ body: createPhaseSchema }),
  requirePermission(PERMISSIONS.PHASE_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    const phase = await roadmapService.createPhase(String(req.params.id), req.body)
    res.status(201).json(phase)
  }),
)

projectsRouter.get(
  '/:id/milestones',
  asyncHandler(async (req, res) => {
    res.json(await roadmapService.listMilestones(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/milestones',
  validate({ body: createMilestoneSchema }),
  requirePermission(PERMISSIONS.MILESTONE_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    const milestone = await roadmapService.createMilestone(String(req.params.id), req.body)
    res.status(201).json(milestone)
  }),
)

projectsRouter.get(
  '/:id/docs',
  asyncHandler(async (req, res) => {
    res.json(await docService.listDocs(String(req.params.id), typeof req.query.q === 'string' ? req.query.q : undefined))
  }),
)

projectsRouter.post(
  '/:id/docs',
  validate({ body: createDocSchema }),
  asyncHandler(async (req, res) => {
    const doc = await docService.createDoc(String(req.params.id), req.body)
    res.status(201).json(doc)
  }),
)

projectsRouter.get(
  '/:id/time-entries',
  asyncHandler(async (req, res) => {
    res.json(await timeService.listTimeEntries(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/time-entries',
  validate({ body: createTimeEntrySchema }),
  asyncHandler(async (req, res) => {
    const entry = await timeService.createTimeEntry(String(req.params.id), req.body)
    res.status(201).json(entry)
  }),
)

projectsRouter.get(
  '/:id/bugs',
  asyncHandler(async (req, res) => {
    const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const q = typeof req.query.q === 'string' ? req.query.q : undefined
    res.json(await bugService.listBugs(String(req.params.id), severity, status, q))
  }),
)

projectsRouter.get(
  '/:id/bugs/export.csv',
  asyncHandler(async (req, res) => {
    const csv = await bugService.exportBugsCsv(String(req.params.id))
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="bugs-${String(req.params.id)}.csv"`)
    res.send(csv)
  }),
)

projectsRouter.get(
  '/:id/bugs/export.xlsx',
  asyncHandler(async (req, res) => {
    const buf = await bugService.exportBugsExcel(String(req.params.id))
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="bugs-${String(req.params.id)}.xlsx"`)
    res.send(buf)
  }),
)

projectsRouter.post(
  '/:id/bugs',
  validate({ body: createBugSchema }),
  requirePermission(PERMISSIONS.BUG_CREATE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    const bug = await bugService.createBug(String(req.params.id), req.body, getRequestUserId(req))
    res.status(201).json(bug)
  }),
)

projectsRouter.get(
  '/:id/devlogs',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined
    res.json(await devlogService.listDevlogs(String(req.params.id), q))
  }),
)

projectsRouter.post(
  '/:id/devlogs',
  validate({ body: createDevlogSchema }),
  asyncHandler(async (req, res) => {
    const log = await devlogService.createDevlog(String(req.params.id), req.body)
    res.status(201).json(log)
  }),
)

projectsRouter.get(
  '/:id/versions',
  asyncHandler(async (req, res) => {
    res.json(await versionService.listVersions(String(req.params.id)))
  }),
)

projectsRouter.post(
  '/:id/versions',
  validate({ body: createVersionSchema }),
  asyncHandler(async (req, res) => {
    const version = await versionService.createVersion(String(req.params.id), req.body)
    res.status(201).json(version)
  }),
)

projectsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await projectService.getProject(String(req.params.id)))
  }),
)

projectsRouter.patch(
  '/:id',
  validate({ body: updateProjectSchema }),
  requirePermission(PERMISSIONS.PROJECT_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    res.json(await projectService.updateProject(String(req.params.id), req.body))
  }),
)

projectsRouter.delete(
  '/:id',
  requirePermission(PERMISSIONS.PROJECT_MANAGE, projectIdFromParams),
  asyncHandler(async (req, res) => {
    await projectService.deleteProject(String(req.params.id))
    res.status(204).end()
  }),
)

projectsRouter.get(
  '/:id/export',
  asyncHandler(async (req, res) => {
    res.json(await backupService.exportProject(String(req.params.id)))
  }),
)
