import { z } from 'zod'

export const createDocSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(100, '标题最多 100 字'),
    content: z.string().default(''),
  })
  .strict()

export const updateDocSchema = createDocSchema.partial()

export const createTimeEntrySchema = z
  .object({
    date: z.string().min(1, '日期不能为空'),
    hours: z.number().min(0.1, '工时至少 0.1 小时').max(24, '单次工时最多 24 小时'),
    note: z.string().default(''),
    taskId: z.string().nullable().optional(),
  })
  .strict()

export type CreateDocInput = z.infer<typeof createDocSchema>
export type UpdateDocInput = z.infer<typeof updateDocSchema>
export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>
