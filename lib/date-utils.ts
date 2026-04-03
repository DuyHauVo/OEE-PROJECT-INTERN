export function clampSeconds(value: number, maxValue: number) {
  return Math.max(0, Math.min(maxValue, value))
}

export function toDateString(date: Date) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

// Semantics: compute local start/end-of-day, then convert to UTC ISO for API params.
export function toStartOfLocalDayUtcIso(date: Date) {
  const local = new Date(date)
  local.setHours(0, 0, 0, 0)
  return local.toISOString()
}

export function toEndOfLocalDayUtcIso(date: Date) {
  const local = new Date(date)
  local.setHours(23, 59, 59, 999)
  return local.toISOString()
}

// Monday -> Sunday week range in local time.
export function getWeekRange(date: Date) {
  const anchor = new Date(date)
  anchor.setHours(0, 0, 0, 0)
  const day = anchor.getDay() // 0 = Sunday, 1 = Monday, ...
  const diffToMonday = day === 0 ? -6 : 1 - day

  const start = new Date(anchor)
  start.setDate(anchor.getDate() + diffToMonday)

  const end = new Date(start)
  end.setDate(start.getDate() + 6)

  return { start, end }
}

