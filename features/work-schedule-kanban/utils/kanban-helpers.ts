import type { CalendarShift, ShiftDef } from '../types/work-schedule-kanban.types'
import { SHIFTS } from '../types/work-schedule-kanban.types'

/** Format a date into "YYYY-MM-DD" key */
export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Number of days in a given month (0-indexed) */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

/** Day-of-week index (0=Sun) for the first day of a month */
export function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay()
}

/** Look up a ShiftDef by id */
export function getShiftDef(id: string): ShiftDef | undefined {
  return SHIFTS.find(s => s.id === id)
}

/** Build initial calendar shifts for a given month (demo data) */
export function generateInitialShifts(today: Date): CalendarShift[] {
  const result: CalendarShift[] = []
  const y = today.getFullYear()
  const m = today.getMonth()
  const days = getDaysInMonth(y, m)

  for (let d = 1; d <= days; d++) {
    const date = new Date(y, m, d)
    const dow = date.getDay()
    const key = formatDateKey(y, m, d)

    if (dow >= 1 && dow <= 5) {
      result.push({ shiftId: 'CS', dateKey: key })
      result.push({ shiftId: 'CC', dateKey: key })
    }
    if (dow >= 1 && dow <= 6) {
      result.push({ shiftId: 'TC1', dateKey: key })
    }
    if (dow === 0) {
      result.push({ shiftId: 'CA4', dateKey: key })
    }
  }
  return result
}

/** Build calendar grid cells for a month */
export function buildCalendarCells(year: number, month: number) {
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfWeek(year, month)
  const cells: Array<{ day: number | null; dateKey: string | null }> = []

  for (let i = 0; i < firstDay; i++) cells.push({ day: null, dateKey: null })
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, dateKey: formatDateKey(year, month, d) })
  }
  return { cells, daysInMonth, firstDay }
}

/** Build a map of dateKey → shiftId[] from a flat array */
export function buildShiftsMap(shifts: CalendarShift[]): Record<string, string[]> {
  const map: Record<string, string[]> = {}
  shifts.forEach(s => {
    if (!map[s.dateKey]) map[s.dateKey] = []
    if (!map[s.dateKey].includes(s.shiftId)) map[s.dateKey].push(s.shiftId)
  })
  return map
}
