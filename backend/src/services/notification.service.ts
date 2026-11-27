import { prisma } from '../prisma'
import { genId } from '../lib/id'

export interface CreateNotificationInput {
  userId: string
  actorId?: string | null
  type: string
  title: string
  content: string
  link: string
}

export function createNotification(input: CreateNotificationInput) {
  return prisma.notification.create({
    data: {
      id: genId('ntf'),
      userId: input.userId,
      actorId: input.actorId ?? null,
      type: input.type,
      title: input.title,
      content: input.content,
      link: input.link,
    },
  })
}

export async function listNotifications(userId: string) {
  const items = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  return { items }
}

export function unreadCount(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } })
}

export async function markRead(id: string, userId: string) {
  await prisma.notification.updateMany({ where: { id, userId }, data: { readAt: new Date() } })
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } })
}
