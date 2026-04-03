'use client'

import { useState, useMemo, useCallback } from 'react'
import type { CalendarShift } from '../types/work-schedule-kanban.types'
import { generateInitialShifts, buildCalendarCells, buildShiftsMap } from '../utils/kanban-helpers'

/** Hook that encapsulates all Kanban calendar state & actions */
export function useWorkScheduleKanban() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [calendarShifts, setCalendarShifts] = useState<CalendarShift[]>(() => generateInitialShifts(today))

  const prevMonth = useCallback(() => {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }, [month])

  const nextMonth = useCallback(() => {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }, [month])

  const goToday = useCallback(() => {
    setYear(today.getFullYear())
    setMonth(today.getMonth())
  }, [today])

  const handleAssignApply = useCallback((added: CalendarShift[], removedKeys: string[]) => {
    setCalendarShifts(prev => {
      const filtered = prev.filter(s => {
        const key = s.dateKey + '|' + s.shiftId
        return !removedKeys.includes(key)
      })
      return [...filtered, ...added]
    })
  }, [])

  const removeShift = useCallback((dateKey: string, shiftId: string) => {
    setCalendarShifts(prev => prev.filter(s => !(s.dateKey === dateKey && s.shiftId === shiftId)))
  }, [])

  const { cells: calendarCells, daysInMonth, firstDay } = useMemo(
    () => buildCalendarCells(year, month),
    [year, month],
  )

  const shiftsMap = useMemo(() => buildShiftsMap(calendarShifts), [calendarShifts])
  const runningDays = useMemo(
    () => Object.values(shiftsMap).filter(arr => arr.length > 0).length,
    [shiftsMap],
  )

  return {
    today,
    year,
    month,
    calendarShifts,
    calendarCells,
    daysInMonth,
    firstDay,
    shiftsMap,
    runningDays,
    prevMonth,
    nextMonth,
    goToday,
    handleAssignApply,
    removeShift,
  }
}
