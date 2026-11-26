import { seedDatabase } from '../src/seed'

seedDatabase()
  .then(() => {
    console.log('[seed] 演示数据写入完成')
  })
  .catch((e) => {
    console.error('[seed] 写入失败', e)
    process.exit(1)
  })
