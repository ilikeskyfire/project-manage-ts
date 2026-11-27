import { z } from 'zod'

const severity = z.enum(['critical', 'major', 'normal', 'minor'])
const bugStatus = z.enum(['open', 'in_progress', 'pending_accept', 'resolved'])

export const createBugSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字'),
    description: z.string().default(''),
    version: z.string().default(''),
    severity: severity.default('normal'),
    status: bugStatus.default('open'),
    assigneeId: z.string().nullable().optional(),
  })
  .strict()

export const updateBugSchema = createBugSchema.partial()

export const createDevlogSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字'),
    date: z.string().min(1, '日期不能为空'),
    link: z.string().default(''),
    cover: z.string().nullable().optional(),
    content: z.string().default(''),
    relatedIds: z.array(z.string()).default([]),
  })
  .strict()

export const updateDevlogSchema = createDevlogSchema.partial()

export type CreateBugInput = z.infer<typeof createBugSchema>
export type UpdateBugInput = z.infer<typeof updateBugSchema>
export type CreateDevlogInput = z.infer<typeof createDevlogSchema>
export type UpdateDevlogInput = z.infer<typeof updateDevlogSchema>
