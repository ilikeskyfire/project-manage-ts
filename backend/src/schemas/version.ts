import { z } from 'zod'

const versionStatus = z.enum(['active', 'released'])

export const createVersionSchema = z
  .object({
    name: z.string().trim().min(1, '版本名不能为空').max(50, '版本名最多 50 字'),
    releaseDate: z.string().nullable().optional(),
    status: versionStatus.default('active'),
  })
  .strict()

export const updateVersionSchema = createVersionSchema.partial()

export type CreateVersionInput = z.infer<typeof createVersionSchema>
export type UpdateVersionInput = z.infer<typeof updateVersionSchema>
