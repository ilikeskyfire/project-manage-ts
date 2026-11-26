import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn.js'

dayjs.locale('zh-cn')

/** 本周开始：周一 00:00 */
export function startOfWeek(d: dayjs.Dayjs): dayjs.Dayjs {
  const dow = d.day() // 0=周日
  const diff = dow === 0 ? -6 : 1 - dow
  return d.startOf('day').add(diff, 'day')
}

/** 本周结束：下周一 00:00（开区间） */
export function endOfWeek(d: dayjs.Dayjs): dayjs.Dayjs {
  return startOfWeek(d).add(7, 'day')
}

/** 目标日期距今天的整天数（负数为已过期） */
export function daysUntil(target: dayjs.Dayjs, now: dayjs.Dayjs = dayjs()): number {
  return target.startOf('day').diff(now.startOf('day'), 'day')
}

/** 字符串转日期；纯日期 YYYY-MM-DD 按本地时区解析 */
export function parseDate(s: string): dayjs.Dayjs {
  return dayjs(s)
}

/** 字符串转 Date；空值返回 null */
export function toDate(s: string | null | undefined): Date | null {
  if (!s) return null
  return dayjs(s).toDate()
}
