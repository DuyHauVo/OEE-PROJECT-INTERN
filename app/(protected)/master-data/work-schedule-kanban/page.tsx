"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight, CalendarDays, CalendarClock, X } from "lucide-react"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useWorkScheduleKanban } from "@/features/work-schedule-kanban/hooks/useWorkScheduleKanban"
import { AssignDayDialog } from "@/features/work-schedule-kanban/components/AssignDayDialog"
import { SHIFTS, CALENDAR_HEADERS, MONTH_NAMES } from "@/features/work-schedule-kanban/types/work-schedule-kanban.types"
import { getShiftDef } from "@/features/work-schedule-kanban/utils/kanban-helpers"

export default function WorkScheduleKanbanPage() {
  const {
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
  } = useWorkScheduleKanban()

  const [assignOpen, setAssignOpen] = useState(false)
  const [deleteInfo, setDeleteInfo] = useState<{ dateKey: string; shiftId: string } | null>(null)

  return (
    <>
      <div className="space-y-5">
        {/* Page Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10">
              <CalendarDays className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Kanban Lịch làm việc</h1>
              <p className="text-xs text-muted-foreground">Thiết lập ca làm việc theo chu kỳ tuần, tháng</p>
            </div>
          </div>

          <div className="flex items-center justify-end w-full sm:w-auto gap-2 flex-wrap">
            <Button
              onClick={() => setAssignOpen(true)}
              variant="outline"
              size="sm"
              className="gap-1.5 border-orange-400 text-orange-600 hover:bg-orange-50"
            >
              <CalendarClock className="h-4 w-4" />
              Chỉ định ngày ca làm
            </Button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex flex-col gap-2.5 text-xs text-muted-foreground bg-card border rounded-lg px-4 py-3">
          <div className="flex items-center gap-4 flex-wrap">
            <span>
              <span className="font-bold text-foreground">{MONTH_NAMES[month]} {year}</span>
            </span>
            <span className="text-border hidden sm:inline">|</span>
            <span>
              Ngày có ca: <span className="font-bold text-primary">{runningDays}</span>/{daysInMonth} ngày
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {SHIFTS.slice(0, 4).map(s => (
              <span key={s.id} className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold border", s.bgColor, s.color, s.borderColor)}>
                {s.code}
              </span>
            ))}
          </div>
        </div>

        {/* Calendar Card */}
        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          {/* Calendar Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} className="p-1.5 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold text-foreground w-36 text-center">
                {MONTH_NAMES[month]} {year}
              </span>
              <button onClick={nextMonth} className="p-1.5 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Button variant="outline" size="sm" onClick={goToday} className="h-7 text-xs">
              Hôm nay
            </Button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b">
            {CALENDAR_HEADERS.map((h, i) => (
              <div
                key={h}
                className={cn(
                  "py-2 text-center text-xs font-bold uppercase tracking-wider",
                  i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-muted-foreground"
                )}
              >
                {h}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 divide-x divide-y">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={`empty-${idx}`} className="min-h-[100px] bg-muted/20" />
              }

              const dayShifts = shiftsMap[cell.dateKey] || []
              const isToday =
                cell.day === today.getDate() &&
                month === today.getMonth() &&
                year === today.getFullYear()
              const dow = (firstDay + cell.day - 1) % 7

              return (
                <div
                  key={cell.dateKey}
                  className={cn(
                    "min-h-[100px] p-1.5 space-y-1 transition-colors",
                    isToday ? "bg-primary/5" : "bg-background hover:bg-muted/30",
                    dow === 0 && "bg-red-50/50"
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={cn(
                        "w-6 h-6 flex items-center justify-center text-xs font-bold rounded-full",
                        isToday
                          ? "bg-primary text-primary-foreground"
                          : dow === 0
                          ? "text-red-500"
                          : dow === 6
                          ? "text-blue-500"
                          : "text-foreground"
                      )}
                    >
                      {cell.day}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    {dayShifts.map(shiftId => {
                      const shift = getShiftDef(shiftId)
                      if (!shift) return null
                      return (
                        <div
                          key={shiftId}
                          onClick={() => setDeleteInfo({ dateKey: cell.dateKey!, shiftId })}
                          className={cn(
                            "group flex items-center justify-center sm:justify-between px-0.5 sm:px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer sm:cursor-default",
                            shift.bgColor, shift.color, shift.borderColor
                          )}
                        >
                          <span className="shrink-0 leading-none">{shift.code}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeleteInfo({ dateKey: cell.dateKey!, shiftId })
                            }}
                            className="hidden sm:block opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 hover:text-red-600 shrink-0"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Chú thích:</span>
          {SHIFTS.map(s => (
            <span key={s.id} className={cn("flex items-center gap-1.5 px-2 py-1 rounded border", s.bgColor, s.borderColor)}>
              <span className={cn("font-bold", s.color)}>{s.code}</span>
              <span className={s.color}>{s.name}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Dialogs */}
      <AssignDayDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        existingShifts={calendarShifts}
        onApply={handleAssignApply}
      />

      <DeleteDialog
        open={!!deleteInfo}
        onOpenChange={(open) => !open && setDeleteInfo(null)}
        title="Xóa ca làm việc"
        description={`Bạn có chắc chắn muốn xóa ca làm việc này không?`}
        onConfirm={() => {
          if (deleteInfo) {
            removeShift(deleteInfo.dateKey, deleteInfo.shiftId)
            setDeleteInfo(null)
          }
        }}
      />
    </>
  )
}
