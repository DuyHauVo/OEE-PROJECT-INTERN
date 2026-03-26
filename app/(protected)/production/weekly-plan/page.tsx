"use client"

import { useState, useCallback, useEffect } from "react"
import { useWeeklyPlanMachinesMock } from "@/features/production/hooks/useProductionMock"
import { TaskCard } from "@/components/oee/task-card"
import { JobDetailModal } from "@/components/oee/job-detail-modal"
import { KPISummary } from "@/components/oee/kpi-summary"
import { useAssignments } from "@/hooks/use-assignments"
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
import { cn } from "@/lib/utils"
import { FileSpreadsheet, FileText, Settings, Pencil, ClipboardList, GripVertical, Calendar, CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react"
import Link from "next/link"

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

const summary = {
  total: 8,
  completed: 2,
  inProgress: 3,
  pending: 3,
}

export default function WeeklyPlanPage() {
  const { tasks } = useAssignments()
  const { data: weeklyPlanMachinesData } = useWeeklyPlanMachinesMock()

  // Calendar view states
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const today = new Date()
    const day = today.getDay()
    const diff = today.getDate() - day + (day === 0 ? -6 : 1)
    return new Date(today.setDate(diff))
  })
  
  const [weekDates, setWeekDates] = useState(getWeekDateRange(currentWeekStart))
  const [machines, setMachines] = useState<Machine[]>([])
  useEffect(() => {
    if (weeklyPlanMachinesData) {
      setMachines(weeklyPlanMachinesData as Machine[])
    }
  }, [weeklyPlanMachinesData])
  const [viewMode, setViewMode] = useState<"week" | "month">("week")
  const [editItem, setEditItem] = useState<any>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [jobDetailModalOpen, setJobDetailModalOpen] = useState(false)
  const [selectedJobDetail, setSelectedJobDetail] = useState<any>(null)
  const [editFormData, setEditFormData] = useState<any>({})
  const [draggedItem, setDraggedItem] = useState<{ machineId: string; fromDate: string; item: ScheduleItem } | null>(null)
  const [dragOverCell, setDragOverCell] = useState<{ machineId: string; date: string } | null>(null)

  // Task detail modal state
  const [selectedTask, setSelectedTask] = useState<any>(null)
  const [taskDetailModalOpen, setTaskDetailModalOpen] = useState(false)

  // Update week dates when currentWeekStart changes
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
  const handleDrop = useCallback((e: React.DragEvent, targetMachineId: string, toDate: string) => {
    e.preventDefault()
    setDragOverCell(null)

    if (!draggedItem) return
    
    const { machineId: fromMachineId, fromDate, item } = draggedItem

    // Don't do anything if dropped on the same cell
    if (fromMachineId === targetMachineId && fromDate === toDate) {
      setDraggedItem(null)
      return
    }

    setMachines(prevMachines => {
      return prevMachines.map(machine => {
        const newSchedule = { ...machine.schedule }

        // Remove from source (if this is the source machine)
        if (machine.id === fromMachineId && newSchedule[fromDate]) {
          newSchedule[fromDate] = newSchedule[fromDate].filter(i => i.id !== item.id)
        }

        // Add to target (if this is the target machine)
        if (machine.id === targetMachineId) {
          const existingItems = newSchedule[toDate] || []
          // Check if item already exists in target
          if (!existingItems.some(i => i.id === item.id)) {
            newSchedule[toDate] = [...existingItems, item]
          }
        }

        return { ...machine, schedule: newSchedule }
      })
    })

    setDraggedItem(null)
  }, [draggedItem])

  // Handle drag end
  const handleDragEnd = useCallback(() => {
    setDraggedItem(null)
    setDragOverCell(null)
  }, [])

  // Helper function to map task status to display label
  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, { label: string; color: string; borderColor: string; bgColor: string }> = {
      pending: { label: "Chờ thực hiện", color: "text-red-700", borderColor: "border-l-red-500", bgColor: "bg-red-50" },
      "in-progress": { label: "Đang thực hiện", color: "text-amber-700", borderColor: "border-l-amber-500", bgColor: "bg-amber-50" },
      completed: { label: "Đã hoàn thành", color: "text-green-700", borderColor: "border-l-green-500", bgColor: "bg-green-50" },
    }
    return statusMap[status] || statusMap.pending
  }

  // Handle task click to show detail modal
  const handleTaskClick = (task: any) => {
    setSelectedTask(task)
    setTaskDetailModalOpen(true)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-50 border-green-300 text-green-700"
      case "in-progress": return "bg-amber-50 border-amber-300 text-amber-700"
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

  return (
    <div className="space-y-6">
        {/* KPI Summary */}
        <KPISummary machines={machines} />

        {/* Legend */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-50 border border-green-300 rounded" />
            <span>Đã hoàn thành</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-amber-50 border border-amber-300 rounded" />
            <span>Đang thực hiện</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-50 border border-red-300 rounded" />
            <span>Chờ thực hiện</span>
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
                  {getWeekRangeDisplay()}/2025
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
                          onDrop={(e) => handleDrop(e, machine.id, date.date)}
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
        <Card className="p-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-slate-100 rounded">
                <ClipboardList className="h-4 w-4 text-slate-600" />
              </div>
              <span className="font-semibold text-sm">Danh sách nhiệm vụ</span>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
              {tasks.length} nhiệm vụ
            </span>
          </div>
          <div className="overflow-y-auto flex-1 space-y-2 p-3">
            {tasks && tasks.length > 0 ? (
              tasks.map((task) => {
                const statusInfo = getStatusDisplay(task.status)
                return (
                  <div
                    key={task.id}
                    onClick={() => handleTaskClick(task)}
                    className={cn(
                      "border-l-4 rounded-r p-3 cursor-pointer transition-all hover:shadow-sm",
                      statusInfo.borderColor,
                      statusInfo.bgColor
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-primary text-sm">{task.jobId}</span>
                          <span className={cn("text-xs font-medium", statusInfo.color)}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-slate-700 mb-0.5">
                          {task.equipmentName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {task.process} · {task.productCode}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-slate-900 text-sm mb-1">
                          KH: {task.targetQuantity.toLocaleString()}
                        </div>
                        <div className="text-xs text-slate-500">
                          <div>{task.startDate} → {task.endDate}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="flex items-center justify-center py-8 text-slate-400">
                <span className="text-sm">Không có nhiệm vụ</span>
              </div>
            )}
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
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Hủy
                </Button>
                <Button className="bg-primary" onClick={() => {
                  console.log("Updating schedule item:", editFormData)
                  setEditDialogOpen(false)
                }}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
        </Dialog>

        {/* Task Detail Modal */}
        <Dialog open={taskDetailModalOpen} onOpenChange={setTaskDetailModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span>Chi tiết: {selectedTask?.jobId}</span>
                <button
                  onClick={() => setTaskDetailModalOpen(false)}
                  className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
                >
                  <X className="h-4 w-4" />
                </button>
              </DialogTitle>
              <DialogDescription>
                Thông tin chi tiết về nhiệm vụ sản xuất
              </DialogDescription>
            </DialogHeader>

            {selectedTask && (
              <div className="space-y-4 py-4">
                {/* Task Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Mã Nhiệm Vụ</Label>
                    <p className="font-mono font-bold text-primary mt-1">{selectedTask.jobId}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Trạng Thái</Label>
                    <div className="mt-1">
                      {(() => {
                        const statusInfo = getStatusDisplay(selectedTask.status)
                        return (
                          <span className={cn("text-xs font-medium px-2 py-1 rounded", statusInfo.color, statusInfo.bgColor)}>
                            {statusInfo.label}
                          </span>
                        )
                      })()}
                    </div>
                  </div>
                </div>

                {/* Equipment & Product Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Thiết Bị</Label>
                    <p className="text-sm font-medium mt-1">{selectedTask.equipmentName}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Mã Sản Phẩm</Label>
                    <p className="text-sm font-mono mt-1">{selectedTask.productCode}</p>
                  </div>
                </div>

                {/* Process & Standard Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Công Đoạn</Label>
                    <p className="text-sm font-medium mt-1">{selectedTask.process}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Thời Gian Chuẩn</Label>
                    <p className="text-sm font-medium mt-1">{selectedTask.standardTime}</p>
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Ngày Bắt Đầu</Label>
                    <p className="text-sm font-medium mt-1">{selectedTask.startDate}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Ngày Kết Thúc</Label>
                    <p className="text-sm font-medium mt-1">{selectedTask.endDate}</p>
                  </div>
                </div>

                {/* Target Quantity */}
                <div>
                  <Label className="text-xs text-slate-500 uppercase">Sản Lượng Mục Tiêu</Label>
                  <p className="text-lg font-bold text-primary mt-1">
                    {selectedTask.targetQuantity.toLocaleString()}
                    <span className="text-sm font-normal text-slate-600 ml-1">sp</span>
                  </p>
                </div>

                {/* Notes */}
                {selectedTask.notes && (
                  <div>
                    <Label className="text-xs text-slate-500 uppercase">Ghi Chú</Label>
                    <p className="text-sm text-slate-600 mt-1">{selectedTask.notes}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setTaskDetailModalOpen(false)}
              >
                Đóng
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      {/* Job Detail Modal */}
      <JobDetailModal
        open={jobDetailModalOpen}
        onOpenChange={setJobDetailModalOpen}
        task={selectedJobDetail}
      />
    </div>
  )
}
