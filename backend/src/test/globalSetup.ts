import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

/** 测试启动前：把 schema 迁移到独立的 test.db（在 backend 目录运行 prisma） */
export default function setup(): void {
  const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  })
}
