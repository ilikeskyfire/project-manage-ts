import { z } from 'zod'

const dateStr = z.string().min(1, '日期不能为空')

export const createPhaseSchema = z
  .object({
    name: z.string().trim().min(1, '名称不能为空').max(50, '名称最多 50 字'),
    goalQuestion: z.string().default(''),
    startDate: dateStr,
    endDate: dateStr,
    items: z.array(z.object({ title: z.string().trim().min(1), done: z.boolean().default(false) })).default([]),
  })
  .strict()

export const updatePhaseSchema = createPhaseSchema.partial()

export const createMilestoneSchema = z
  .object({
    title: z.string().trim().min(1, '标题不能为空').max(50, '标题最多 50 字'),
    date: dateStr.optional(),
    doneAt: z.string().nullable().optional(),
    doneCount: z.number().int().min(0).nullable().optional(),
    totalCount: z.number().int().min(0).nullable().optional(),
    phaseIds: z.array(z.string()).min(1, '至少关联一个阶段'),
  })
  .strict()

export const updateMilestoneSchema = createMilestoneSchema.partial()

export type CreatePhaseInput = z.infer<typeof createPhaseSchema>
export type UpdatePhaseInput = z.infer<typeof updatePhaseSchema>
export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>
