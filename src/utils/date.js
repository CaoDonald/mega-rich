/**
 * 统一日期格式化。使用本地日期而非 toISOString()（UTC），
 * 避免东八区用户选择当天 00:00 时被转成前一天。
 */
export function toDateString(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (isNaN(date.getTime())) return toDateString(new Date())
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** 从 YYYY-MM-DD 解析为本地 Date，避免 new Date('2025-12-01') 被当作 UTC */
export function parseDateString(value) {
  if (value instanceof Date) return value
  if (typeof value === 'number') return new Date(value)
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '')
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return new Date(value)
}
