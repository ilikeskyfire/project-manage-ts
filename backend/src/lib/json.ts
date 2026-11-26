/** 多值字段（项目类型/技术栈/平台、任务标签、日志关联 id）在 SQLite 中以 JSON 文本存储 */

export function encodeArray(arr: string[] | null | undefined): string {
  return JSON.stringify(arr ?? [])
}

export function decodeArray(s: string): string[] {
  if (!s) return []
  try {
    const v: unknown = JSON.parse(s)
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
