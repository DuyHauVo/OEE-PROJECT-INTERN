"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { TaskCard } from "@/features/production/components/task-card"
import { JobDetailModal } from "@/features/production/components/job-detail-modal"
import { KPISummary } from "@/features/master-data/components/kpi-summary"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useDevices } from "@/features/device/hooks/useDevices"
import { useProductionTasks, useUpdateTask } from "@/features/production/hooks/useProductionTasks"
import { Device, ProductionTask } from "@/lib/types"
import { toast } from "sonner"
import { Loader2, FileSpreadsheet, FileText, Settings, Pencil, ClipboardList, GripVertical, Calendar, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { format, startOfWeek, addDays, isSameDay, parseISO, differenceInDays } from "date-fns"


// Utility function to get week dates
const getWeekDateRange = (referenceDate: Date) => {
  const date = new Date(referenceDate)
  const day = date.getDay()
  // Get Monday of the week (day 1 is Monday in our case)
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(date.setDate(diff))
  
  const weekDates = []
  const dayNames = ["TH.2", "TH.3", "TH.4", "TH.5", "TH.6", "TH.7", "CN"]
  
  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(monday)
    currentDate.setDate(monday.getDate() + i)
    const isToday = currentDate.toDateString() === new Date().toDateString()
    weekDates.push({
      day: dayNames[i],
      date: `${String(currentDate.getDate()).padStart(2, '0')}/${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
      isToday,
    })
  }
  
  return weekDates
}

// Type for schedule item
interface ScheduleItem {
  id: string
  jobId: string
  productCode: string
  process: string
  targetQty: number
  completedQty?: number
  status: "completed" | "in-progress" | "pending"
}

interface Machine {
  id: string
  name: string
  code: string
  status: string
  schedule: Record<string, ScheduleItem[]>
}



export default function WeeklyPlanPage() {
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    return startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday
  })

  const [weekDates, setWeekDates] = useState(getWeekDateRange(currentWeekStart))
  const [viewMode, setViewMode] = useState<"week" | "month">("week")
  const [editItem, setEditItem] = useState<any>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [jobDetailModalOpen, setJobDetailModalOpen] = useState(false)
  const [selectedJobDetail, setSelectedJobDetail] = useState<any>(null)
  const [editFormData, setEditFormData] = useState<any>({})
  const [draggedItem, setDraggedItem] = useState<{ machineId: string; fromDate: string; item: ScheduleItem } | null>(null)
  const [dragOverCell, setDragOverCell] = useState<{ machineId: string; date: string } | null>(null)

  // ---- React Query hooks ----
  const { data: deviceList = [], isLoading: loadingDevices } = useDevices()
  const { data: taskList = [], isLoading: loadingTasks } = useProductionTasks()
  const updateMutation = useUpdateTask()
  const loading = loadingDevices || loadingTasks

  // ---- Rebuild machines from hook data whenever data or week changes ----
  const derivedMachines = useMemo(() => {
    const currentWeekDates = getWeekDateRange(currentWeekStart)

    const machineMap: Record<string, Machine> = {}
    deviceList.forEach((dev: Device) => {
      machineMap[dev.key] = {
        id: dev._id || dev.id,
        name: dev.deviceName,
        code: dev.key,
        status: "idle",
        schedule: {}
      }
    })

    taskList.forEach((task: ProductionTask) => {
      const mId = task.key
      if (!machineMap[mId]) return

      const start = task.startDate ? parseISO(task.startDate) : (task.date ? parseISO(task.date) : null)
      const end = task.endDate ? parseISO(task.endDate) : start
      if (!start || !end) return

      currentWeekDates.forEach(wd => {
        const dayIndex = ["TH.2", "TH.3", "TH.4", "TH.5", "TH.6", "TH.7", "CN"].indexOf(wd.day)
        const cellDate = new Date(currentWeekStart)
        cellDate.setDate(currentWeekStart.getDate() + dayIndex)
        cellDate.setHours(0, 0, 0, 0)

        const checkStart = new Date(start); checkStart.setHours(0, 0, 0, 0)
        const checkEnd = new Date(end); checkEnd.setHours(0, 0, 0, 0)

        if (cellDate >= checkStart && cellDate <= checkEnd) {
          if (!machineMap[mId].schedule[wd.date]) machineMap[mId].schedule[wd.date] = []
          if (!machineMap[mId].schedule[wd.date].find(i => i.jobId === task.jobId)) {
            let uiStatus: ScheduleItem['status'] = "pending"
            
            // Prioritize root status field
            if (task.status === "completed") {
              uiStatus = "completed"
            } else if (task.status === "in-progress") {
              uiStatus = "in-progress"
            } else {
              // Fallback to shifts if status is undefined/pending
              const allShifts = task.shifts || []
              const hasCompleted = allShifts.some(s => s.status?.toLowerCase().includes("hoàn") || s.status?.toLowerCase() === "completed")
              const hasInProgress = allShifts.some(s => s.status?.toLowerCase().includes("chạy") || s.status?.toLowerCase().includes("đang"))
              
              if (hasCompleted) uiStatus = "completed"
              else if (hasInProgress) uiStatus = "in-progress"
            }

            machineMap[mId].schedule[wd.date].push({
              id: task._id || task.id || "",
              jobId: task.jobId,
              productCode: task.productId,
              process: task.process || "",
              targetQty: task.targetQuantity,
              completedQty: task.actualQuantity,
              status: uiStatus,
            })
          }
        }
      })
    })

    return Object.values(machineMap)
  }, [deviceList, taskList, currentWeekStart])

  // Local state for UI-only drag overrides (not persisted)
  const [localMachines, setLocalMachines] = useState<Machine[]>([])
  useEffect(() => { setLocalMachines(derivedMachines) }, [derivedMachines])
  const machines = localMachines.length > 0 ? localMachines : derivedMachines

  // Sync weekDates whenever week changes
  useEffect(() => {
    setWeekDates(getWeekDateRange(currentWeekStart))
  }, [currentWeekStart])


  // Handle week navigation
  const handlePreviousWeek = () => {
    const previousWeek = new Date(currentWeekStart)
    previousWeek.setDate(previousWeek.getDate() - 7)
    setCurrentWeekStart(previousWeek)
  }

  const handleNextWeek = () => {
    const nextWeek = new Date(currentWeekStart)
    nextWeek.setDate(nextWeek.getDate() + 7)
    setCurrentWeekStart(nextWeek)
  }

  // Get formatted week range for display
  const getWeekRangeDisplay = () => {
    const startDate = weekDates[0].date
    const endDate = weekDates[6].date
    return `${startDate} - ${endDate}`
  }

  // Handle drag start
  const handleDragStart = useCallback((e: React.DragEvent, machineId: string, fromDate: string, item: ScheduleItem) => {
    setDraggedItem({ machineId, fromDate, item })
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", item.id)
  }, [])

  // Handle drag over
  const handleDragOver = useCallback((e: React.DragEvent, machineId: string, date: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverCell({ machineId, date })
  }, [])

  // Handle drag leave
  const handleDragLeave = useCallback(() => {
    setDragOverCell(null)
  }, [])

  // Handle drop
  const handleDrop = useCallback(async (e: React.DragEvent, targetMachineId: string, targetMachineCode: string, targetMachineName: string, toDate: string) => {

    e.preventDefault()
    setDragOverCell(null)

    if (!draggedItem) return
    
    const { machineId: fromMachineId, fromDate, item } = draggedItem

    // Don't do anything if dropped on the same cell
    if (fromMachineId === targetMachineId && fromDate === toDate) {
      setDraggedItem(null)
      return
    }

    // Identify target date index to calculate its full YYYY-MM-DD
    const dayIndex = weekDates.findIndex(wd => wd.date === toDate)
    const fromDayIndex = weekDates.findIndex(wd => wd.date === fromDate)
    if (dayIndex === -1 || fromDayIndex === -1) {
      setDraggedItem(null)
      return
    }

    // Identify original task for multi-day shift calculation
    const originalTask = taskList.find(t => (t._id || t.id) === item.id)
    if (!originalTask) {
      setDraggedItem(null)
      return
    }

    // Calculate full dates
    const dropFullDate = addDays(currentWeekStart, dayIndex)
    const fromFullDate = addDays(currentWeekStart, fromDayIndex)
    const newDateStr = format(dropFullDate, "yyyy-MM-dd")

    // Multi-day block shift logic: shift start/end by the same offset
    const offsetDays = differenceInDays(dropFullDate, fromFullDate)
    
    let updatedStartDate = originalTask.startDate || originalTask.date
    let updatedEndDate = originalTask.endDate || updatedStartDate

    if (offsetDays !== 0) {
      updatedStartDate = format(addDays(parseISO(updatedStartDate), offsetDays), "yyyy-MM-dd")
      updatedEndDate = format(addDays(parseISO(updatedEndDate), offsetDays), "yyyy-MM-dd")
    }


    // Persist to backend
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        dto: {
          date: newDateStr,
          startDate: updatedStartDate,
          endDate: updatedEndDate,
          key: targetMachineCode, // also allows changing machine
          deviceName: targetMachineName, // Ensure required field for backend
        }
      })
      toast.success("Đã cập nhật kế hoạch")
    } catch (error) {
      toast.error("Không thể cập nhật kế hoạch")
      console.error("Drop update error:", error)
      // If error, we don't update local state or we should revert? 
      // Actually derivedMachines will re-sync from taskList anyway
      setDraggedItem(null)
      return
    }

    // Local UI update (optional but makes it smoother)
    setLocalMachines((prevMachines: Machine[]) => {
      return prevMachines.map((machine: Machine) => {
        const newSchedule = { ...machine.schedule }

        // Remove from source (if this is the source machine)
        if (machine.id === fromMachineId && newSchedule[fromDate]) {
          newSchedule[fromDate] = newSchedule[fromDate].filter((i: ScheduleItem) => i.id !== item.id)
        }

        // Add to target (if this is the target machine)
        if (machine.id === targetMachineId) {
          const existingItems = newSchedule[toDate] || []
          // Check if item already exists in target
          if (!existingItems.some((i: ScheduleItem) => i.id === item.id)) {
            newSchedule[toDate] = [...existingItems, item]
          }
        }

        return { ...machine, schedule: newSchedule }
      })
    })

    setDraggedItem(null)
  }, [draggedItem, weekDates, currentWeekStart, updateMutation])



  // Handle drag end
  const handleDragEnd = useCallback(() => {
    setDraggedItem(null)
    setDragOverCell(null)
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-emerald-50 border-emerald-300 text-emerald-700"
      case "in-progress": return "bg-amber-50 border-amber-300 text-amber-700"
      case "paused": return "bg-orange-50 border-orange-300 text-orange-700"
      case "pending": return "bg-red-50 border-red-300 text-red-700"
      default: return "bg-muted border-border text-muted-foreground"
    }
  }


  // Calculate SL MỤC TIÊU and SL HOÀN THÀNH per day column
  const getDayTotals = (dateStr: string) => {
    let targetTotal = 0
    let completedTotal = 0
    machines.forEach(machine => {
      const items = machine.schedule[dateStr] || []
      // Deduplicate by jobId to avoid counting repeated job spans
      const seen = new Set<string>()
      items.forEach(item => {
        if (!seen.has(item.jobId)) {
          seen.add(item.jobId)
          targetTotal += item.targetQty || 0
          completedTotal += item.completedQty || 0
        }
      })
    })
    return { targetTotal, completedTotal }
  }

  const getMachineStatusColor = (status: string) => {
    switch (status) {
      case "running": return "text-status-running"
      case "idle": return "text-status-idle"
      case "has-job": return "text-status-running"
      default: return "text-muted-foreground"
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-slate-500 font-medium">Đang tải kế hoạch tuần...</p>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* KPI Summary */}
        <KPISummary machines={machines} />

        {/* Legend */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-emerald-50 border border-emerald-300 rounded" />
            <span>Đã hoàn thành</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-amber-50 border border-amber-300 rounded" />
            <span>Đang thực hiện</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-50 border border-orange-300 rounded" />
            <span>Đang tạm dừng</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-50 border border-red-300 rounded" />
            <span>Chưa thực hiện</span>
          </div>

          <div className="flex items-center gap-2 ml-4">
            <span className="font-bold text-slate-900">KH</span>
            <span>Mục tiêu</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-green-600">HT</span>
            <span>Hoàn thành</span>
          </div>
        </div>

        {/* Weekly Schedule */}
        <Card className="overflow-hidden">
          <div className="space-y-4 border-b p-4">
            {/* Week Navigation Bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={handlePreviousWeek}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-base font-semibold min-w-64 text-center">
                  {getWeekRangeDisplay()}/{currentWeekStart.getFullYear()}
                </span>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={handleNextWeek}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Title and Controls */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Biểu đồ kế hoạch {viewMode === "week" ? "tuần" : "tháng"}
              </h2>
              <div className="flex items-center gap-2">
                {/* View Mode Toggle */}
                <div className="flex items-center border rounded-lg">
                  <Button 
                    variant={viewMode === "week" ? "default" : "ghost"} 
                    size="sm"
                    className="rounded-r-none"
                    onClick={() => setViewMode("week")}
                  >
                    <CalendarDays className="h-4 w-4 mr-2" />
                    Tuần
                  </Button>
                  <Button 
                    variant={viewMode === "month" ? "default" : "ghost"} 
                    size="sm"
                    className="rounded-l-none"
                    onClick={() => setViewMode("month")}
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    Tháng
                  </Button>
                </div>
                <Link href="/production/assignment">
                  <Button variant="outline" className="gap-2">
                    <ClipboardList className="h-4 w-4" />
                    Phân công sản xuất
                  </Button>
                </Link>
                <Button variant="outline" size="icon">
                  <FileSpreadsheet className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon">
                  <FileText className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-sidebar text-sidebar-foreground">
                  <th className="p-3 text-left font-medium border-r border-sidebar-border min-w-48">
                    THIẾT BỊ
                  </th>
                  {weekDates.map((date) => (
                    <th
                      key={date.date}
                      className={cn(
                        "p-3 text-center font-medium border-r border-sidebar-border min-w-32",
                        date.isToday && "bg-primary/20"
                      )}
                    >
                      <div className="text-xs text-sidebar-foreground/70">{date.day}</div>
                      <div className={cn(date.isToday && "text-primary font-bold")}>{date.date}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {machines.map((machine) => (
                  <tr key={machine.id} className="border-b">
                    <td className="p-3 border-r">
                      <div className="font-semibold">{machine.name}</div>
                      <div className="text-xs text-muted-foreground">{machine.code}</div>
                      <div className={cn("text-xs mt-1", getMachineStatusColor(machine.status))}>
                        {machine.status === "running" ? "Đang chạy" : 
                         machine.status === "has-job" ? "Có lệnh" : "Chờ"}
                      </div>
                    </td>
                    {weekDates.map((date) => {
                      const items = machine.schedule[date.date] || []
                      const isDropTarget = dragOverCell?.machineId === machine.id && dragOverCell?.date === date.date
                      return (
                        <td
                          key={date.date}
                          className={cn(
                            "p-2 border-r align-top min-w-32 transition-colors",
                            date.isToday && "bg-primary/5",
                            isDropTarget && "bg-blue-100 ring-2 ring-blue-400 ring-inset"
                          )}
                          onDragOver={(e) => handleDragOver(e, machine.id, date.date)}
                          onDragLeave={handleDragLeave}
                          onDrop={(e) => handleDrop(e, machine.id, machine.code, machine.name, date.date)}
                        >

                          {items.map((item) => (
                            <TaskCard
                              key={item.id}
                              id={item.id}
                              jobId={item.jobId}
                              productCode={item.productCode}
                              process={item.process}
                              targetQty={item.targetQty}
                              completedQty={item.completedQty}
                              status={item.status}
                              isDragging={draggedItem?.item.id === item.id}
                              isDragOver={false}
                              onDragStart={(e) => handleDragStart(e, machine.id, date.date, item)}
                              onDragEnd={handleDragEnd}
                              onClick={() => {
                                setSelectedJobDetail({
                                  ...item,
                                  equipmentName: machine.name,
                                  equipmentCode: machine.code,
                                })
                                setJobDetailModalOpen(true)
                              }}
                            />
                          ))}
                        </td>
                      )
                    })}
                  </tr>
                ))}

                {/* SL MỤC TIÊU row */}
                <tr className="border-t-2 border-slate-300 bg-slate-50">
                  <td className="p-3 border-r">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">SL Mục tiêu</span>
                  </td>
                  {weekDates.map((date) => {
                    const { targetTotal } = getDayTotals(date.date)
                    return (
                      <td
                        key={date.date}
                        className={cn(
                          "p-3 border-r text-center",
                          date.isToday && "bg-primary/5"
                        )}
                      >
                        <span className="font-bold text-slate-900 text-sm">
                          {targetTotal > 0 ? targetTotal.toLocaleString() : "–"}
                        </span>
                      </td>
                    )
                  })}
                </tr>

                {/* SL HOÀN THÀNH row */}
                <tr className="border-t border-slate-200 bg-green-50/50">
                  <td className="p-3 border-r">
                    <span className="text-xs font-bold text-green-700 uppercase tracking-wide">SL Hoàn thành</span>
                  </td>
                  {weekDates.map((date) => {
                    const { completedTotal } = getDayTotals(date.date)
                    return (
                      <td
                        key={date.date}
                        className={cn(
                          "p-3 border-r text-center",
                          date.isToday && "bg-primary/5"
                        )}
                      >
                        <span className="font-bold text-green-600 text-sm">
                          {completedTotal > 0 ? completedTotal.toLocaleString() : "–"}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Bottom panels: Machine stats + Task list */}
      <div className="grid grid-cols-2 gap-4">

        {/* Thống kê theo máy */}
        <Card className="p-0 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b">
            <div className="p-1.5 bg-slate-100 rounded">
              <Settings className="h-4 w-4 text-slate-600" />
            </div>
            <span className="font-semibold text-sm">Thống kê theo máy</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-2 font-medium">Thiết bị</th>
                  <th className="text-center px-3 py-2 font-medium">Lệnh</th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-green-600">✓</span>
                  </th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-amber-500">⚙</span>
                  </th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-red-500">⏳</span>
                  </th>
                  <th className="text-right px-3 py-2 font-medium">SL Mục tiêu</th>
                  <th className="text-right px-4 py-2 font-medium">SL Hoàn thành</th>
                </tr>
              </thead>
              <tbody>
                {machines.map((machine) => {
                  // Collect unique jobs across all days
                  const jobMap = new Map<string, { status: string; targetQty: number; completedQty: number; machineName: string; machineCode: string; productCode: string; process: string; startDate: string; endDate: string }>()
                  Object.entries(machine.schedule).forEach(([date, items]) => {
                    items.forEach(item => {
                      if (!jobMap.has(item.jobId)) {
                        jobMap.set(item.jobId, {
                          status: item.status,
                          targetQty: item.targetQty,
                          completedQty: item.completedQty || 0,
                          machineName: machine.name,
                          machineCode: machine.code,
                          productCode: item.productCode,
                          process: item.process,
                          startDate: date,
                          endDate: date,
                        })
                      } else {
                        const existing = jobMap.get(item.jobId)!
                        existing.endDate = date
                        // Promote status: completed > in-progress > pending
                        if (item.status === "completed") existing.status = "completed"
                        else if (item.status === "in-progress" && existing.status === "pending") existing.status = "in-progress"
                      }
                    })
                  })
                  const jobs = Array.from(jobMap.values())
                  const totalJobs = jobs.length
                  const completedJobs = jobs.filter(j => j.status === "completed").length
                  const inProgressJobs = jobs.filter(j => j.status === "in-progress").length
                  const pendingJobs = jobs.filter(j => j.status === "pending").length
                  const totalTarget = jobs.reduce((sum, j) => sum + j.targetQty, 0)
                  const totalCompleted = jobs.reduce((sum, j) => sum + j.completedQty, 0)

                  return (
                    <tr key={machine.id} className="border-b hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-800">{machine.name}</div>
                        <div className="text-xs text-slate-400">{machine.code}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-blue-600">'{totalJobs}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-green-600">'{completedJobs}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-amber-500">'{inProgressJobs}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-red-500">'{pendingJobs}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="font-bold text-slate-900">'{totalTarget.toLocaleString()}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {totalCompleted > 0
                          ? <span className="font-bold text-green-600">'{totalCompleted.toLocaleString()}</span>
                          : <span className="text-slate-400">–</span>
                        }
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Danh sách nhiệm vụ */}
        <Card className="p-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-slate-100 rounded">
                <ClipboardList className="h-4 w-4 text-slate-600" />
              </div>
              <span className="font-semibold text-sm">Danh sách nhiệm vụ</span>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
              {(() => {
                const allJobs = new Set<string>()
                machines.forEach(m => Object.values(m.schedule).forEach(items => items.forEach(i => allJobs.add(i.jobId))))
                return allJobs.size
              })()} nhiệm vụ
            </span>
          </div>
          <div className="divide-y overflow-y-auto max-h-[360px]">
            {(() => {
              // Collect all unique jobs across all machines
              const jobMap = new Map<string, {
                jobId: string; machineName: string; machineCode: string;
                productCode: string; process: string; targetQty: number;
                completedQty: number; status: string; startDate: string; endDate: string
              }>()
              machines.forEach(machine => {
                Object.entries(machine.schedule).forEach(([date, items]) => {
                  items.forEach(item => {
                    if (!jobMap.has(item.jobId)) {
                      jobMap.set(item.jobId, {
                        jobId: item.jobId,
                        machineName: machine.name,
                        machineCode: machine.code,
                        productCode: item.productCode,
                        process: item.process,
                        targetQty: item.targetQty,
                        completedQty: item.completedQty || 0,
                        status: item.status,
                        startDate: date,
                        endDate: date,
                      })
                    } else {
                      const existing = jobMap.get(item.jobId)!
                      existing.endDate = date
                      if (item.status === "completed") existing.status = "completed"
                      else if (item.status === "in-progress" && existing.status === "pending") existing.status = "in-progress"
                    }
                  })
                })
              })
              return Array.from(jobMap.values()).map(job => (
                <div key={job.jobId} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors">
                  {/* Left colored border indicator */}
                  <div className={cn(
                    "w-1 self-stretch rounded-full shrink-0",
                    job.status === "completed" ? "bg-emerald-500" :
                    job.status === "in-progress" ? "bg-blue-500" : "bg-amber-500"
                  )} />
                  {/* Job ID */}
                  <div className="w-28 shrink-0">
                    <span className="font-mono text-xs font-bold text-blue-600">{job.jobId}</span>
                  </div>
                  {/* Machine + Product */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-slate-800 truncate">{job.machineName}</div>
                    <div className="text-xs text-slate-400 truncate">{job.process} · {job.productCode}</div>
                  </div>
                  {/* KH / HT */}
                  <div className="text-sm text-right shrink-0 w-24">
                    <div className="font-bold text-slate-900 text-xs">KH: {job.targetQty.toLocaleString()}</div>
                    {job.completedQty > 0 && (
                      <div className="font-bold text-green-600 text-xs">HT: {job.completedQty.toLocaleString()}</div>
                    )}
                  </div>
                  {/* Status badge */}
                  <div className="shrink-0">
                    {job.status === "completed" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700">Đã hoàn thành</span>
                    )}
                    {job.status === "in-progress" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-700">Đang thực hiện</span>
                    )}
                    {job.status === "paused" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full border border-orange-300 bg-orange-50 text-orange-700">Đang tạm dừng</span>
                    )}
                    {job.status === "pending" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full border border-red-300 bg-red-50 text-red-700">Chưa thực hiện</span>
                    )}

                  </div>
                  {/* Date range */}
                  <div className="text-xs text-slate-400 text-right shrink-0 w-20">
                    <div>{currentWeekStart.getFullYear()}-{job.startDate.replace("/", "-")}</div>
                    <div className="flex items-center gap-0.5 justify-end">
                      <span>→</span>
                      <span>{currentWeekStart.getFullYear()}-{job.endDate.replace("/", "-")}</span>
                    </div>
                  </div>
                </div>
              ))
            })()}
          </div>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa nhiệm vụ tuần</DialogTitle>
            <DialogDescription>
              Cập nhật thông tin nhiệm vụ {editItem?.jobId}
            </DialogDescription>
          </DialogHeader>
          
          {editItem && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Mã nhiệm vụ</Label>
                  <Input 
                    value={editFormData.jobId || ""} 
                    readOnly
                    className="mt-1.5 bg-muted"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Mã sản phẩm</Label>
                  <Input 
                    value={editFormData.productCode || ""} 
                    readOnly
                    className="mt-1.5 bg-muted"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Sản lượng kế hoạch</Label>
                  <Input 
                    type="number"
                    value={editFormData.targetQty || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, targetQty: parseInt(e.target.value) })}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Sản lượng hoàn thành</Label>
                  <Input 
                    type="number"
                    value={editFormData.completedQty || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, completedQty: parseInt(e.target.value) })}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Trạng thái</Label>
                  <Select 
                    value={editFormData.status} 
                    onValueChange={(value) => setEditFormData({ ...editFormData, status: value })}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder="Chọn trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Chờ thực hiện</SelectItem>
                      <SelectItem value="in-progress">Đang thực hiện</SelectItem>
                      <SelectItem value="paused">Tạm dừng</SelectItem>
                      <SelectItem value="completed">Hoàn thành</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Hủy
                </Button>
                <Button className="bg-primary" onClick={async () => {
                  try {
                    await updateMutation.mutateAsync({
                      id: editItem.id,
                      dto: {
                        targetQuantity: editFormData.targetQty,
                        actualQuantity: editFormData.completedQty,
                        status: editFormData.status
                      }
                    })
                    setEditDialogOpen(false)
                  } catch (err) {
                    // Error handled by mutation
                  }
                }}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Job Detail Modal */}
      <JobDetailModal
        open={jobDetailModalOpen}
        onOpenChange={setJobDetailModalOpen}
        task={selectedJobDetail}
      />
    </AppLayout>
  )
}
