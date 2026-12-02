/**
 * 周归零 —— 惰性判定 + weekKey（决策四）
 * 训练周：重置时刻（默认周一 06:00）→ 下一周同一时刻
 * 做法：把当前时间回拨「重置小时数」，再取所在周的周一日期。
 * 重置时刻可由用户在设置里改（0–23 点整），因此所有入口都要带上 resetHour。
 */

export const DEFAULT_RESET_HOUR = 6

export function resetHourOf(hour: number | undefined | null): number {
  if (hour === undefined || hour === null || Number.isNaN(hour)) return DEFAULT_RESET_HOUR
  return Math.max(0, Math.min(23, Math.floor(hour)))
}

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 训练周键，如 "2026-11-30"（该训练周周一日期） */
export function weekKeyOf(now: Date = new Date(), resetHour: number = DEFAULT_RESET_HOUR): string {
  const shiftMs = resetHourOf(resetHour) * 60 * 60 * 1000
  const shifted = new Date(now.getTime() - shiftMs)
  const day = shifted.getDay() // 0=周日
  const diffToMonday = (day + 6) % 7
  const monday = new Date(shifted)
  monday.setDate(shifted.getDate() - diffToMonday)
  monday.setHours(0, 0, 0, 0)
  return toISODate(monday)
}

/** 当前训练周内的星期几（1..7）。用回拨后的时间，保证重置前仍算上一天 */
export function trainingWeekdayOf(now: Date = new Date(), resetHour: number = DEFAULT_RESET_HOUR): number {
  const shiftMs = resetHourOf(resetHour) * 60 * 60 * 1000
  const shifted = new Date(now.getTime() - shiftMs)
  const d = shifted.getDay()
  return d === 0 ? 7 : d
}

/** 该训练周的起止时间（用于展示与调试） */
export function weekRange(weekKey: string, resetHour: number = DEFAULT_RESET_HOUR): { start: Date; end: Date } {
  const [y, m, d] = weekKey.split('-').map(Number)
  const hour = resetHourOf(resetHour)
  const start = new Date(y, m - 1, d, hour, 0, 0, 0)
  const end = new Date(start.getTime() + 7 * 24 * 3600 * 1000)
  return { start, end }
}

/** 下一次重置的时间点（用于「距重置还有 X 天」的提示） */
export function nextResetAt(now: Date = new Date(), resetHour: number = DEFAULT_RESET_HOUR): Date {
  const key = weekKeyOf(now, resetHour)
  return weekRange(key, resetHour).end
}

export function formatDateCN(d: Date): string {
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function formatResetHour(hour: number): string {
  return `${String(resetHourOf(hour)).padStart(2, '0')}:00`
}

/** 「周一 06:00」这类文案 */
export function resetLabel(hour: number): string {
  return `周一 ${formatResetHour(hour)}`
}

/**
 * 某个时刻属于哪个「训练日」，格式 YYYY-M-D。
 * 用于判断一条训练会话是不是今天开的——跨天之后旧会话就该收尾了。
 */
export function trainingDayKey(ts: number | Date, resetHour: number = DEFAULT_RESET_HOUR): string {
  const d = new Date(ts instanceof Date ? ts.getTime() : ts)
  d.setHours(d.getHours() - resetHourOf(resetHour))
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}
