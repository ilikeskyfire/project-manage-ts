import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const fixturesDir = resolve(__dirname, '../../../test/fixtures')

function read<T>(name: string): T {
  const p = resolve(fixturesDir, name)
  if (!existsSync(p)) throw new Error(`fixture 不存在：${p}`)
  return JSON.parse(readFileSync(p, 'utf-8')) as T
}

export interface SeedUser {
  id: string
  name: string
  jobTitle: string
  email: string
  avatarColor: string
}

export interface SeedProject {
  id: string
  name: string
  tagline: string
  description: string
  logo: string | null
  cover: string
  types: string[]
  stacks: string[]
  platforms: string[]
  ownerId: string
  createdAt: string
  updatedAt: string
}

export interface SeedProjectMember {
  id: string
  projectId: string
  userId: string
  role: string
}

export interface SeedSubTask {
  id: string
  title: string
  done: boolean
}

export interface SeedTask {
  id: string
  projectId: string
  statusId: string
  title: string
  description: string
  priority: string
  labels: string[]
  dueDate: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
  subtasks: SeedSubTask[]
}

export interface SeedPhaseItem {
  id: string
  title: string
  done: boolean
}

export interface SeedPhase {
  id: string
  projectId: string
  name: string
  goalQuestion: string
  startDate: string
  endDate: string
  order: number
  items: SeedPhaseItem[]
}

export interface SeedMilestone {
  id: string
  projectId: string
  title: string
  date: string
  doneAt: string | null
  phases: string[]
  order: number
}

export interface SeedDoc {
  id: string
  projectId: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface SeedDevLog {
  id: string
  projectId: string
  title: string
  date: string
  link: string
  cover: string | null
  content: string
  relatedIds: string[]
  createdAt: string
  updatedAt: string
}

export interface SeedBug {
  id: string
  projectId: string
  title: string
  description: string
  version: string
  severity: string
  status: string
  createdAt: string
  resolvedAt: string | null
}

export interface SeedTimeEntry {
  id: string
  projectId: string
  taskId: string | null
  date: string
  hours: number
  note: string
  createdAt: string
}

export interface SeedActivity {
  id: string
  projectId: string
  type: string
  title: string
  at: string
}

export interface SeedVersion {
  id: string
  projectId: string
  name: string
  releaseDate: string | null
  status: string
}

export interface SeedData {
  users: SeedUser[]
  projects: SeedProject[]
  projectMembers: SeedProjectMember[]
  taskStatuses: { id: string; projectId: string; name: string; color: string; order: number; isDone: boolean }[]
  tasks: SeedTask[]
  phases: SeedPhase[]
  milestones: SeedMilestone[]
  docs: SeedDoc[]
  devlogs: SeedDevLog[]
  bugs: SeedBug[]
  timeEntries: SeedTimeEntry[]
  activities: SeedActivity[]
  versions: SeedVersion[]
}

export function readFixtures(): SeedData {
  return {
    users: read<SeedUser[]>('user.json'),
    projects: read<SeedProject[]>('projects.json'),
    projectMembers: read<SeedProjectMember[]>('project-members.json'),
    taskStatuses: read<SeedData['taskStatuses']>('task-statuses.json'),
    tasks: read<SeedTask[]>('tasks.json'),
    phases: read<SeedPhase[]>('phases.json'),
    milestones: read<SeedMilestone[]>('milestones.json'),
    docs: read<SeedDoc[]>('docs.json'),
    devlogs: read<SeedDevLog[]>('devlogs.json'),
    bugs: read<SeedBug[]>('bugs.json'),
    timeEntries: read<SeedTimeEntry[]>('time-entries.json'),
    activities: read<SeedActivity[]>('activities.json'),
    versions: read<SeedVersion[]>('versions.json'),
  }
}
