// ─── Types ───────────────────────────────────────────────────────────────────

export interface ShiftDef {
  id: string
  code: string
  name: string
  color: string
  bgColor: string
  borderColor: string
}

export interface CalendarShift {
  shiftId: string
  dateKey: string // "YYYY-MM-DD"
}

export interface AssignedShiftRow {
  id: string
  shiftId: string
  code: string
  name: string
  startTime: string
  endTime: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const SHIFTS: ShiftDef[] = [
  { id: "CS",   code: "CS",   name: "CA SÁNG",  color: "text-green-700",  bgColor: "bg-green-100",  borderColor: "border-green-400" },
  { id: "CC",   code: "CC",   name: "CA CHIỀU", color: "text-blue-700",   bgColor: "bg-blue-100",   borderColor: "border-blue-400" },
  { id: "CT",   code: "CT",   name: "CA TỐI",   color: "text-indigo-700", bgColor: "bg-indigo-100", borderColor: "border-indigo-400" },
  { id: "CA4",  code: "CA4",  name: "CA4",      color: "text-red-700",    bgColor: "bg-red-100",    borderColor: "border-red-400" },
  { id: "TC1",  code: "TC1",  name: "TĂNG CA 1",color: "text-slate-600",  bgColor: "bg-slate-100",  borderColor: "border-slate-400" },
  { id: "TC2",  code: "TC2",  name: "TĂNG CA 2",color: "text-slate-600",  bgColor: "bg-slate-100",  borderColor: "border-slate-400" },
  { id: "CA1",  code: "CA1",  name: "CA 1",     color: "text-teal-700",   bgColor: "bg-teal-100",   borderColor: "border-teal-400" },
  { id: "CA2",  code: "CA2",  name: "CA 2",     color: "text-orange-700", bgColor: "bg-orange-100", borderColor: "border-orange-400" },
]

export const CALENDAR_HEADERS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]

export const MONTH_NAMES = [
  "Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6",
  "Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12",
]

/** Shift master data with start/end times */
export const SHIFT_MASTER: Record<string, { code: string; name: string; startTime: string; endTime: string }> = {
  "CS": { code: "CS", name: "CA SÁNG", startTime: "06:00", endTime: "14:00" },
  "CC": { code: "CC", name: "CA CHIỀU", startTime: "14:00", endTime: "22:00" },
  "CT": { code: "CT", name: "CA TỐI", startTime: "22:00", endTime: "06:00" },
  "CA4": { code: "CA4", name: "CA4", startTime: "08:00", endTime: "17:30" },
  "TC1": { code: "TC1", name: "TĂNG CA 1", startTime: "06:00", endTime: "14:00" },
  "TC2": { code: "TC2", name: "TĂNG CA 2", startTime: "14:00", endTime: "22:00" },
  "CA1": { code: "CA1", name: "CA 1", startTime: "06:00", endTime: "14:00" },
  "CA2": { code: "CA2", name: "CA 2", startTime: "14:00", endTime: "22:00" },
}
