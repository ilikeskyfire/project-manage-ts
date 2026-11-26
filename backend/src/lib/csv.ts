/** 生成 CSV 文本（UTF-8 带 BOM，\r\n 换行，含逗号/引号/换行的字段做转义） */
export function toCsv(rows: Record<string, unknown>[], headers: string[]): string {
  const esc = (v: unknown): string => {
    const s = v === null || v === undefined ? '' : String(v)
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  const lines: string[] = [headers.join(',')]
  for (const row of rows) {
    lines.push(headers.map((h) => esc(row[h])).join(','))
  }
  return `\uFEFF${lines.join('\r\n')}`
}
