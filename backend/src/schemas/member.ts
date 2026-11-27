import { z } from 'zod'

const ROLE = ['admin', 'developer', 'tester', 'product'] as const

export const createMemberSchema = z
  .object({
    userId: z.string().min(1, '用户不能为空'),
    role: z.enum(ROLE).optional(),
  })
  .strict()

export const updateMemberSchema = z
  .object({
    role: z.enum(ROLE),
  })
  .strict()

export type CreateMemberInput = z.infer<typeof createMemberSchema>
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>
