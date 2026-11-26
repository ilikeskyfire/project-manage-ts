import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: './src/test/globalSetup.ts',
    // 多个测试文件共享同一个 test.db，串行执行避免数据竞争
    fileParallelism: false,
    env: {
      DATABASE_URL: 'file:./test.db',
      NODE_ENV: 'test',
      TZ: 'Asia/Shanghai',
    },
    hookTimeout: 30000,
    testTimeout: 30000,
  },
})
