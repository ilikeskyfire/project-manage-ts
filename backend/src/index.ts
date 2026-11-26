import { createApp } from './app'
import { env } from './env'
import { prisma } from './prisma'

async function main(): Promise<void> {
  // SQLite：开启 WAL 与外键约束
  await prisma.$queryRawUnsafe('PRAGMA journal_mode=WAL;')
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys=ON;')

  const app = createApp()
  app.listen(env.port, () => {
    console.log(`[api] listening on http://localhost:${env.port}`)
  })
}

main().catch((e) => {
  console.error('[api] 启动失败', e)
  process.exit(1)
})
