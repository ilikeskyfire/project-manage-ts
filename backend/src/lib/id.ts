import { randomBytes } from 'node:crypto'

/** 生成本地 id：前缀 + 8 位随机串 */
export function genId(prefix: string): string {
  return `${prefix}_${randomBytes(4).toString('hex')}`
}
