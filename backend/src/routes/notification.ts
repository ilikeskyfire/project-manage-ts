import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler'
import { getRequestUserId } from '../middleware/auth'
import * as notificationService from '../services/notification.service'

export const notificationRouter = Router()

notificationRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = getRequestUserId(req)
    const [list, unread] = await Promise.all([
      notificationService.listNotifications(userId),
      notificationService.unreadCount(userId),
    ])
    res.json({ ...list, unreadCount: unread })
  }),
)

notificationRouter.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    await notificationService.markRead(String(req.params.id), getRequestUserId(req))
    res.status(204).end()
  }),
)

notificationRouter.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    await notificationService.markAllRead(getRequestUserId(req))
    res.status(204).end()
  }),
)
