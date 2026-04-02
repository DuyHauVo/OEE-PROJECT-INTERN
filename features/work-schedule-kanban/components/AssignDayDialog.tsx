'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  Plus,
  X,
  CalendarClock,
  Wrench,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import type { CalendarShift, AssignedShiftRow } from '../types/work-schedule-kanban.types'
import { SHIFTS, SHIFT_MASTER } from '../types/work-schedule-kanban.types'
import { getShiftDef } from '../utils/kanban-helpers'

interface AssignDayDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  existingShifts: CalendarShift[]
  onApply: (added: CalendarShift[], removed: string[]) => void
}

export function AssignDayDialog({ open, onOpenChange, existingShifts, onApply }: AssignDayDialogProps) {
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [mode, setMode] = useState<'assign' | 'rest'>('assign')
  const [selectedShift, setSelectedShift] = useState('')
  const [assignedRows, setAssignedRows] = useState<AssignedShiftRow[]>([])
  const [addError, setAddError] = useState<string | null>(null)

  const handleAddShift = () => {
    if (!selectedShift) {
      setAddError('Vui lòng chọn ca làm việc')
      return
    }
    const shift = getShiftDef(selectedShift)
    if (!shift) return

    if (assignedRows.find(r => r.shiftId === selectedShift)) {
      setAddError('Ca làm việc đã tồn tại')
      return
    }

    const shiftMaster = SHIFT_MASTER[selectedShift]
    if (!shiftMaster) return

    setAssignedRows(prev => [...prev, {
      id: `row-${Date.now()}`,
      shiftId: shift.id,
      code: shift.code,
      name: shift.name,
      startTime: shiftMaster.startTime,
      endTime: shiftMaster.endTime,
    }])
    setSelectedShift('')
    setAddError(null)
    toast.success('Đã thêm ca làm việc')
  }

  const handleRemoveRow = (id: string) => {
    setAssignedRows(prev => prev.filter(r => r.id !== id))
  }

  const handleApply = () => {
    if (!fromDate || !toDate) {
      toast.error('Vui lòng chọn khoảng ngày')
      return
    }

    const from = new Date(fromDate)
    const to = new Date(toDate)

    if (from > to) {
      toast.error('Từ ngày phải nhỏ hơn hoặc bằng đến ngày')
      return
    }

    if (mode === 'assign' && assignedRows.length === 0) {
      toast.error('Vui lòng thêm ít nhất 1 ca làm việc')
      return
    }

    if (mode === 'assign') {
      let hasOverlap = false
      for (let i = 0; i < assignedRows.length; i++) {
        for (let j = i + 1; j < assignedRows.length; j++) {
          const row1 = assignedRows[i]
          const row2 = assignedRows[j]
          if (!(row1.endTime <= row2.startTime || row2.endTime <= row1.startTime)) {
            hasOverlap = true
            break
          }
        }
        if (hasOverlap) break
      }
      if (hasOverlap) {
        toast.error('Các ca làm việc có thời gian trùng lặp')
        return
      }
    }

    const addedShifts: CalendarShift[] = []
    const removedKeys: string[] = []

    if (mode === 'rest') {
      const cur = new Date(from)
      while (cur <= to) {
        const key = cur.toISOString().split('T')[0]
        existingShifts.filter(s => s.dateKey === key).forEach(s => removedKeys.push(s.dateKey + '|' + s.shiftId))
        cur.setDate(cur.getDate() + 1)
      }
    }

    if (mode === 'assign') {
      const cur = new Date(from)
      while (cur <= to) {
        const key = cur.toISOString().split('T')[0]
        for (const row of assignedRows) {
          if (!existingShifts.some(s => s.dateKey === key && s.shiftId === row.shiftId)) {
            addedShifts.push({ shiftId: row.shiftId, dateKey: key })
          }
        }
        cur.setDate(cur.getDate() + 1)
      }
    }

    onApply(addedShifts, removedKeys)
    handleClose()
    toast.success(mode === 'assign'
      ? `Đã chỉ định ca làm việc từ ${fromDate} đến ${toDate}`
      : `Đã xóa ca từ ${fromDate} đến ${toDate}`)
  }

  const handleClose = () => {
    setFromDate('')
    setToDate('')
    setMode('assign')
    setSelectedShift('')
    setAssignedRows([])
    setAddError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[760px] p-0 gap-0">
        <DialogHeader className="px-6 py-5 border-b flex flex-row items-start gap-4 space-y-0">
          <div className="p-2 rounded-lg bg-orange-100">
            <CalendarClock className="h-5 w-5 text-orange-600" />
          </div>
          <div className="flex-1">
            <DialogTitle className="text-base font-semibold">Chỉ định ngày ca làm</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-0.5">
              Thêm hoặc xóa ca làm việc trong khoảng thời gian
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Date range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Từ ngày <span className="text-red-500">*</span>
              </Label>
              <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Đến ngày <span className="text-red-500">*</span>
              </Label>
              <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="h-10" />
            </div>
          </div>

          {/* Mode selection */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Chức năng <span className="text-red-500">*</span>
            </Label>
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: 'assign', label: 'Xác định chỉ định thời gian phạm vi công việc', icon: CalendarClock, color: 'border-primary bg-primary/5 text-primary' },
                { id: 'rest',   label: 'Nghỉ ngơi trong khoảng thời gian được chỉ định',  icon: Wrench,       color: 'border-amber-400 bg-amber-50 text-amber-700' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => { setMode(opt.id as typeof mode); setAddError(null) }}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg border-2 text-left transition-all text-sm font-medium',
                    mode === opt.id ? opt.color : 'border-border bg-background text-foreground hover:bg-muted/50'
                  )}
                >
                  <opt.icon className="h-4 w-4 shrink-0" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Assign mode: shift list */}
          {mode === 'assign' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Select value={selectedShift} onValueChange={v => { setSelectedShift(v); setAddError(null) }}>
                  <SelectTrigger className="h-10 flex-1">
                    <SelectValue placeholder="Chọn ca làm việc..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SHIFTS.map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        <div className="flex items-center gap-2">
                          <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-bold border', s.bgColor, s.color, s.borderColor)}>
                            {s.code}
                          </span>
                          <span>{s.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={handleAddShift} className="gap-1.5 shrink-0">
                  <Plus className="h-4 w-4" />
                  Thêm mới
                </Button>
              </div>

              {addError && (
                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {addError}
                </div>
              )}

              {assignedRows.length > 0 && (
                <div className="border rounded-lg overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Mã ca</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tên ca</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Thời gian vào ca</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Thời gian ra ca</th>
                        <th className="px-3 py-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {assignedRows.map(row => {
                        const shift = getShiftDef(row.shiftId)
                        return (
                          <tr key={row.id}>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {shift && (
                                <span className={cn('px-2 py-0.5 rounded text-xs font-bold border', shift.bgColor, shift.color, shift.borderColor)}>
                                  {shift.code}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-foreground">{row.name}</td>
                            <td className="px-3 py-2 text-foreground font-medium">{row.startTime}</td>
                            <td className="px-3 py-2 text-foreground font-medium">{row.endTime}</td>
                            <td className="px-3 py-2 text-center">
                              <button
                                onClick={() => handleRemoveRow(row.id)}
                                className="p-1 rounded text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-muted/30">
          <Button variant="outline" onClick={handleClose} className="gap-1.5">
            <X className="h-4 w-4" />
            Hủy
          </Button>
          <Button
            onClick={handleApply}
            className={cn(
              'gap-1.5',
              mode === 'rest'
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-primary text-primary-foreground'
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            Xác định
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
