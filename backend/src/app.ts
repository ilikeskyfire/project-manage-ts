import express from 'express'
import cors from 'cors'
import { env } from './env'
import { meRouter } from './routes/me'
import { devRouter } from './routes/dev'
import { projectsRouter } from './routes/projects'
import { statusesRouter, tasksRouter } from './routes/tasks'
import { milestonesRouter, phasesRouter } from './routes/roadmap'
import { docRouter } from './routes/doc'
import { timeRouter } from './routes/time'
import { bugRouter } from './routes/bug'
import { memberRouter } from './routes/member'
import { notificationRouter } from './routes/notification'
import { devlogRouter } from './routes/devlog'
import { uploadRouter, uploadsDir } from './routes/upload'
import { versionRouter } from './routes/version'
import { aiRouter } from './routes/ai'
import { notFound } from './middleware/notFound'
import { errorHandler } from './middleware/errorHandler'

export function createApp(): express.Express {
  const app = express()

  app.use(
    cors({
      origin: env.nodeEnv === 'production' ? false : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    }),
  )
  app.use(express.json({ limit: '6mb' }))

  app.use('/api/me', meRouter)
  app.use('/api/projects', projectsRouter)
  app.use('/api/tasks', tasksRouter)
  app.use('/api/task-statuses', statusesRouter)
  app.use('/api/phases', phasesRouter)
  app.use('/api/milestones', milestonesRouter)
  app.use('/api/docs', docRouter)
  app.use('/api/time-entries', timeRouter)
  app.use('/api/bugs', bugRouter)
  app.use('/api/members', memberRouter)
  app.use('/api/notifications', notificationRouter)
  app.use('/api/devlogs', devlogRouter)
  app.use('/api/versions', versionRouter)
  app.use('/api/ai', aiRouter)
  app.use('/api/uploads', uploadRouter)
  app.use('/uploads', express.static(uploadsDir))
  app.use('/api/dev', devRouter)

  app.use('/api', notFound)
  app.use(errorHandler)

  return app
}
