import { z } from 'zod'

const projectType = z.enum(['web', 'mobile', 'desktop', 'backend', 'data', 'tool', 'ai', 'other'])
const techStack = z.enum(['react', 'vue', 'nextjs', 'node', 'java', 'go', 'python', 'dotnet', 'flutter', 'other'])
const platform = z.enum(['web', 'windows', 'macos', 'ios', 'android', 'linux', 'docker', 'miniprogram'])

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(2, '名称至少 2 个字').max(40, '名称最多 40 个字'),
    tagline: z.string().trim().min(1, '一句话定位不能为空').max(60, '一句话定位最多 60 字'),
    description: z.string().default(''),
    logo: z.string().nullable().optional(),
    cover: z.string().min(1, '封面不能为空'),
    types: z.array(projectType).min(1, '至少选择一个项目类型'),
    stacks: z.array(techStack).min(1, '至少选择一个技术栈'),
    platforms: z.array(platform).min(1, '至少选择一个目标平台'),
  })
  .strict()

export const updateProjectSchema = createProjectSchema.partial()

export const importProjectSchema = z
  .object({
    version: z.literal(1, { errorMap: () => ({ message: '不支持的备份版本' }) }),
    project: z.object({
      name: z.string(),
      tagline: z.string(),
      description: z.string(),
      logo: z.string().nullable(),
      cover: z.string(),
      types: z.array(z.string()),
      stacks: z.array(z.string()),
      platforms: z.array(z.string()),
    }),
  })
  .passthrough()

export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>
export type ImportProjectInput = z.infer<typeof importProjectSchema>
