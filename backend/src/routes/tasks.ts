import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { validate } from '../middleware/validate'
import { updateStatusSchema, updateTaskSchema } from '../schemas/task'
import * as taskService from '../services/task.service'

export const tasksRouter = Router()

tasksRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await taskService.getTask(String(req.params.id)))
  }),
)

tasksRouter.patch(
  '/:id',
  validate({ body: updateTaskSchema }),
  asyncHandler(async (req, res) => {
    res.json(await taskService.updateTask(String(req.params.id), req.body))
  }),
)

tasksRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await taskService.deleteTask(String(req.params.id))
    res.status(204).end()
  }),
)

export const statusesRouter = Router()

statusesRouter.patch(
  '/:id',
  validate({ body: updateStatusSchema }),
  asyncHandler(async (req, res) => {
    res.json(await taskService.updateStatus(String(req.params.id), req.body))
  }),
)

statusesRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await taskService.deleteStatus(String(req.params.id))
    res.status(204).end()
  }),
)
