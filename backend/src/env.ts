import 'dotenv/config'

const missing = ['DATABASE_URL'].filter((k) => !process.env[k])
if (missing.length > 0) {
  console.error(`[env] 缺少环境变量：${missing.join(', ')}，请参考 .env.example`)
  process.exit(1)
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: process.env.DATABASE_URL as string,
  tz: process.env.TZ ?? 'Asia/Shanghai',
  deepseekApiKey: process.env.DEEPSEEK_API_KEY ?? '',
  deepseekBaseUrl: process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com',
  deepseekModel: process.env.DEEPSEEK_MODEL ?? 'deepseek-chat',
}
