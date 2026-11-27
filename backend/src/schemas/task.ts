import { z } from 'zod'

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(200, '标题最多 200 字'),
    description: z.string().default(''),
    statusId: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    labels: z.array(z.string()).default([]),
    dueDate: z.string().nullable().optional(),
    assigneeId: z.string().nullable().optional(),
    subtasks: z.array(z.object({ title: z.string().trim().min(1), done: z.boolean().default(false) })).default([]),
  })
  .strict()

export const updateTaskSchema = createTaskSchema.partial()

export const createStatusSchema = z
  .object({
    name: z.string().trim().min(1, '名称不能为空').max(20, '名称最多 20 字'),
    color: z.string().default('#888888'),
  })
  .strict()

export const updateStatusSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    color: z.string().optional(),
    order: z.number().int().optional(),
  })
  .strict()

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
export type CreateStatusInput = z.infer<typeof createStatusSchema>
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>
