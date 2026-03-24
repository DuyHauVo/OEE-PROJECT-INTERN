"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppLayout } from "@/components/layout/app-layout"
import { useTasksContext } from "@/features/production/hooks/tasks-context"
import { TaskDetailDialog } from "@/features/production/components/task-detail-dialog"
import { StartSuccessDialog } from "@/features/production/components/start-success-dialog"
import { OEEMetricsCard } from "@/features/production/components/oee-metrics-card"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { getProductionTasks, getProductionTaskById, updateProductionTask, type ProductionTask as ApiTask } from "@/lib/api/production-helpers.api"
import { getStoppageReasons } from "@/lib/api/stoppage-reasons.api"
import { getNgReasons } from "@/lib/api/ng-reasons.api"
import { useUpdateTask } from "@/features/production/hooks/useProductionTasks"
import { Loader2, RotateCcw, Play, Eye, CheckCircle, RefreshCw, List, Grid3x3, X, AlertTriangle, PartyPopper, Pencil, Pause, AlertCircle, Square, ArrowLeft, Save, Plus } from "lucide-react"
import { toast } from "sonner"

// ---- UI Task type (mapped from API ProductionTask) ----
type Task = {
  id: string        // maps to _id
  _id: string
  jobId: string
  equipmentId: string
  equipmentName: string
  productId: string
  productCode: string
  process: string
  targetQuantity: number
  standardTime: string
  startDate: string
  endDate: string
  status: 'pending' | 'in-progress' | 'completed' | 'paused'
  notes: string
}

function mapApiTask(t: ApiTask): Task {
  // Derive status from shifts or use root status
  const allShifts = t.shifts || []
  let status: Task['status'] = (t as any).status || 'pending'
  
  if (!(t as any).status) {
    if (allShifts.some(s => {
      const st = (s.status || '').toLowerCase()
      return st.includes('hoàn') || st === 'completed'
    }) && allShifts.every(s => {
      const st = (s.status || '').toLowerCase()
      return st.includes('hoàn') || st === 'completed'
    })) {
      status = 'completed'
    } else if (allShifts.some(s => {
      const st = (s.status || '').toLowerCase()
      return st.includes('chạy') || st.includes('đang') || st === 'running' || st.includes('thực hiện') || st === 'in-progress'
    })) {
      status = 'in-progress'
    } else if (allShifts.some(s => s.status?.toLowerCase().includes('tạm') || s.status?.toLowerCase() === 'paused')) {
      status = 'paused'
    }
  } else if ((t as any).status === 'paused') {
    status = 'paused'
  }
  return {
    id: t._id || '',
    _id: t._id || '',
    jobId: t.jobId || '',
    equipmentId: t.key,
    equipmentName: t.deviceName,
    productId: t.productId || '',
    productCode: t.productId || '',
    process: t.process || '',
    targetQuantity: t.targetQuantity || 0,
    standardTime: t.standardTime?.toString() || '',
    startDate: (t as any).startDate || (t.date ? t.date.slice(0, 10) : ''),
    endDate: (t as any).endDate || '',
    status,
    notes: '',
  }
}

// Utility function to format time in HH:MM:SS
const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function TaskSelectionPage() {
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [stoppageReasonsData, setStoppageReasonsData] = useState<Array<{ name: string }>>([])
  const [ngReasonsData, setNgReasonsData] = useState<Array<{ name: string }>>([])
  const [equipmentFilter, setEquipmentFilter] = useState("all")
  const [processFilter, setProcessFilter] = useState("all")
  const [taskCodeFilter, setTaskCodeFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [viewMode, setViewMode] = useState<"list" | "grid">("list")
  const updateMutation = useUpdateTask()

  // Dialog states
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [dialogMode, setDialogMode] = useState<"confirm" | "view" | "success">("confirm")
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [startDialogOpen, setStartDialogOpen] = useState(false)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false)
  const [incidentDialogOpen, setIncidentDialogOpen] = useState(false)
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false)
  const [completionSuccessDialogOpen, setCompletionSuccessDialogOpen] = useState(false)

  // Timer for running production
  const [runningTime, setRunningTime] = useState(0)
  const [isRunning, setIsRunning] = useState(false)

  // Production update form
  const [updateForm, setUpdateForm] = useState({
    batchQuantity: 40,
    cumulativeQuantity: 40,
    machineStatus: "running",
    ngQuantity: 0,
    ngRatio: 0,
    ngReason: "",
    stoppageInterval: "",
    stoppageReason: "",
  })

  // NG entries list
  const [ngEntries, setNgEntries] = useState<Array<{ id: string; time: string; quantity: number; reason: string }>>([])
  // Stoppage entries list
  const [stoppageEntries, setStoppageEntries] = useState<Array<{ id: string; time: string; interval: string; reason: string }>>([])
  // Mock IoT stoppage intervals
  const [iotStoppageIntervals] = useState([
    "06:12 – 06:28",
    "07:45 – 07:52",
    "09:03 – 09:34",
  ])

  // OEE calculation state
  const [oeeMetrics, setOeeMetrics] = useState({
    availability: 0,
    performance: 0,
    quality: 0,
    oee: 0,
  })

  // Pause production form
  const [pauseForm, setPauseForm] = useState({
    reason: "",
    notes: "",
  })

  // Incident report form
  const [incidentForm, setIncidentForm] = useState({
    type: "",
    description: "",
    severity: "normal",
  })

  // NG entry form state (separate from updateForm for input fields)
  const [ngEntryForm, setNgEntryForm] = useState({
    quantity: "",
    reason: "",
  })
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isRunning) {
      interval = setInterval(() => {
        setRunningTime(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isRunning])

  // Fetch tasks from API
  const fetchTasks = async () => {
    setLoading(true)
    try {
      const data = await getProductionTasks()
      if (Array.isArray(data)) {
        setTasks(data.map(mapApiTask))
      }
    } catch (e: any) {
      toast.error("Lỗi khi tải danh sách nhiệm vụ: " + e.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch all reference data
  useEffect(() => {
    fetchTasks()
    getStoppageReasons().then(d => { if(Array.isArray(d)) setStoppageReasonsData(d) })
    getNgReasons().then(d => { if(Array.isArray(d)) setNgReasonsData(d) })
  }, [])

  // Calculate OEE metrics
  useEffect(() => {
    if (!selectedTask) return

    // Calculate Availability (A) = Running Time / Total Production Time
    // Assume 8-hour shift = 28800 seconds
    const totalTime = 28800
    const stopageTime = stoppageEntries.reduce((acc, s) => {
      if (s.interval.includes('–')) {
        const [from, to] = s.interval.split('–').map(t => {
          const [h, m] = t.trim().split(':')
          return parseInt(h) * 3600 + parseInt(m) * 60
        })
        return acc + (to - from)
      }
      return acc
    }, 0)
    const availability = ((runningTime) / (totalTime - stopageTime)) * 100

    // Calculate Performance (P) = (Actual Qty × Cycle Time) / Running Time
    // Cycle time = standard time converted to seconds
    const cycleTimeSeconds = updateForm.batchQuantity > 0 ? runningTime / updateForm.cumulativeQuantity : 0
    const performance = updateForm.cumulativeQuantity > 0 ? (updateForm.cumulativeQuantity * cycleTimeSeconds / runningTime) * 100 : 0

    // Calculate Quality (Q) = (Total Qty - NG Qty) / Total Qty
    const quality = updateForm.cumulativeQuantity > 0 
      ? ((updateForm.cumulativeQuantity - updateForm.ngQuantity) / updateForm.cumulativeQuantity) * 100 
      : 100

    // Calculate OEE = A × P × Q
    const oee = (availability / 100) * (Math.min(performance, 100) / 100) * (quality / 100) * 100

    setOeeMetrics({
      availability: Math.min(availability, 100),
      performance: Math.min(performance, 100),
      quality: Math.min(quality, 100),
      oee: oee,
    })
  }, [runningTime, updateForm.cumulativeQuantity, updateForm.ngQuantity, updateForm.batchQuantity, stoppageEntries, selectedTask])

  // Format time as HH:MM:SS
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  // Get unique processes
  const processes = Array.from(new Set(tasks.map(a => a.process)))

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (equipmentFilter !== "all" && task.equipmentId !== equipmentFilter) return false
      if (processFilter !== "all" && task.process !== processFilter) return false
      if (taskCodeFilter && !task.jobId.includes(taskCodeFilter.toUpperCase())) return false
      if (statusFilter !== "all" && task.status !== statusFilter) return false
      return true
    })
  }, [tasks, equipmentFilter, processFilter, taskCodeFilter, statusFilter])

  // Calculate progress
  const getProgress = (status: string, index: number) => {
    const progressMap: Record<string, number> = {
      completed: 100,
      "in-progress": [0, 30, 65][index % 3] || 0,
      pending: 0,
    }
    return progressMap[status] || 0
  }

  // Get priority label with icon
  const getPriorityBadge = (status: string, index: number) => {
    if (status === "completed") return { label: "Thấp", icon: "▼", color: "border-green-400 bg-green-50 text-green-700" }
    if (status === "in-progress") return { label: "Trung bình", icon: "●", color: "border-orange-400 bg-orange-50 text-orange-700" }
    return { label: "Cao", icon: "▲", color: "border-red-400 bg-red-50 text-red-700" }
  }

  // Handle view button click
  const handleView = (task: Task) => {
    setSelectedTask(task)
    setViewDialogOpen(true)
  }

  // Handle start button click
  const handleStart = (task: Task) => {
    setSelectedTask(task)
    setDialogMode("confirm")
    setStartDialogOpen(true)
  }

  // Confirm start production
  const confirmStartProduction = async () => {
    if (!selectedTask) return
    try {
      // Call API
      const originalTask = await getProductionTaskById(selectedTask.id)
      const currentShifts = originalTask.shifts || []
      
      let updatedShifts = []
      if (currentShifts.length > 0) {
        updatedShifts = currentShifts.map((s, idx) => idx === 0 ? { ...s, status: "In-progress" } : s)
      } else {
        updatedShifts = [{ shiftName: "Ca Sáng", status: "In-progress", employeeName: [] }]
      }

      await updateMutation.mutateAsync({
        id: selectedTask.id,
        dto: {
          ...originalTask,
          status: 'in-progress',
          shifts: updatedShifts
        }
      })
      
      // Update local state temporarily
      setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: "in-progress" } : t))
      setSelectedTask({ ...selectedTask, status: "in-progress" })
      setDialogMode("success")
      setStartDialogOpen(true)
      fetchTasks() // fetch in background

      // Tự động chuyển trang sau 1.5 giây
      setTimeout(() => {
        openUpdateFromSuccess()
      }, 1500)
    } catch (e: any) {
      toast.error("Không thể bắt đầu: " + e.message)
    }
  }

  // Open update dialog from success dialog
  const openUpdateFromSuccess = () => {
    setStartDialogOpen(false) // Close task detail dialog
    
    // Get the current production updates from local storage
    const updateRecord = {
      id: String(Date.now()),
      timestamp: new Date().toLocaleString("vi-VN"),
      jobId: selectedTask?.jobId || "",
      equipmentName: selectedTask?.equipmentName || "",
      productCode: selectedTask?.productCode || "",
      process: selectedTask?.process || "",
      shift: "Ca Sáng",
      completedQuantity: 0,
      ngQuantity: 0,
      stopReasonCode: "",
      stopReasonName: "",
      stopDuration: 0,
      notes: "",
    }
    
    // Optionally store the task context if needed by the next page
    if (selectedTask) {
      localStorage.setItem("currentActiveTask", JSON.stringify(selectedTask))
    }
    
    router.push("/production/update")
  }

  // Handle save update and navigate to update page
  const handleSaveUpdate = async () => {
    if (!selectedTask) return

    // Create update record payload for db API mapping (In reality, we'd call an operational update API here)
    // For now we'll update the actualQuantity on the ProductionTask
    const isCompleted = selectedTask.targetQuantity && updateForm.cumulativeQuantity >= selectedTask.targetQuantity
    const newStatus = isCompleted ? "completed" : "in-progress"

    try {
      await updateMutation.mutateAsync({
        id: selectedTask.id,
        dto: {
          actualQuantity: updateForm.cumulativeQuantity,
          status: newStatus,
          shifts: [{ shiftName: "Ca Sáng", status: newStatus === "completed" ? "Hoàn thành" : "Đang chạy", employeeName: [] }]
        }
      })

      if (isCompleted) {
        setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: "completed" } : t))
      }

      setIsRunning(false)
      setUpdateDialogOpen(false)
      toast.success("Đã ghi nhận dữ liệu sản xuất!")
      fetchTasks()
      router.push("/production/update")
    } catch (e: any) {
      toast.error("Không thể lưu: " + e.message)
    }
  }

  // Add NG entry handler
  // Add NG entry handler with validation and feedback
  const handleAddNgEntry = () => {
    // Validation
    const quantity = parseInt(ngEntryForm.quantity) || 0
    if (!quantity || quantity <= 0) {
      return
    }
    if (!ngEntryForm.reason || ngEntryForm.reason.trim() === "") {
      return
    }

    const newEntry = {
      id: `ng-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      quantity: quantity,
      reason: ngEntryForm.reason,
    }
    setNgEntries([...ngEntries, newEntry])
    // Reset form
    setNgEntryForm({ quantity: "", reason: "" })
  }

  // Add Stoppage entry handler
  const handleAddStoppageEntry = () => {
    if (!updateForm.stoppageInterval || !updateForm.stoppageReason) return
    const newEntry = {
      id: `stop-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      interval: updateForm.stoppageInterval,
      reason: updateForm.stoppageReason,
    }
    setStoppageEntries([...stoppageEntries, newEntry])
    setUpdateForm(f => ({ ...f, stoppageInterval: "", stoppageReason: "" }))
  }

  // Handle pause production
  const handlePauseProduction = () => {
    if (!pauseForm.reason) return
    setUpdateForm(f => ({ ...f, machineStatus: "paused" }))
    setIsRunning(false)
    setPauseDialogOpen(false)
  }

  // Handle report incident
  const handleReportIncident = () => {
    if (!incidentForm.type) return
    setUpdateForm(f => ({ ...f, machineStatus: "error" }))
    setIsRunning(false)
    setIncidentDialogOpen(false)
  }

  // Handle complete task
  const handleCompleteTask = async () => {
    if (!selectedTask) return
    try {
      await updateMutation.mutateAsync({
        id: selectedTask.id,
        dto: {
          actualQuantity: updateForm.cumulativeQuantity,
          status: 'completed',
          shifts: [{ shiftName: "Ca Sáng", status: "Hoàn thành", employeeName: [] }]
        }
      })
      setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: "completed" } : t))
      
      setCompleteDialogOpen(false)
      setCompletionSuccessDialogOpen(true)
      setUpdateForm(f => ({ ...f, machineStatus: "idle" }))
      setIsRunning(false)
      fetchTasks()
    } catch (e: any) {
      toast.error("Lỗi: " + e.message)
    }
  }

  // Handle return to list after completion
  const handleReturnToList = () => {
    setCompletionSuccessDialogOpen(false)
    setUpdateDialogOpen(false)
    setSelectedTask(null)
    setPauseForm({ reason: "", notes: "" })
    setIncidentForm({ type: "", description: "", severity: "normal" })
  }

  // Get action button
  const getActionButton = (task: Task, index: number) => {
    if (task.status === "completed") {
      return (
        <div className="flex items-center gap-2 text-green-600 border border-green-300 rounded-md px-3 py-1.5">
          <CheckCircle className="h-4 w-4" />
          <span className="text-xs font-medium">Hoàn thành</span>
        </div>
      )
    }
    if (task.status === "in-progress") {
      return (
        <Button 
          size="sm" 
          variant="outline" 
          className="text-blue-600 border-blue-300 gap-1"
          onClick={() => handleView(task)}
        >
          <Eye className="h-3 w-3" />
          Xem
        </Button>
      )
    }
    return (
      <Button 
        size="sm" 
        className="bg-blue-600 hover:bg-blue-700 text-white gap-1"
        onClick={() => handleStart(task)}
      >
        <Play className="h-3 w-3" />
        Bắt đầu
      </Button>
    )
  }

  const now = new Date()
  const currentShift = `Ca Sáng (06:00-14:00)`

  return (
    <AppLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Bắt đầu sản xuất</h1>
            <p className="text-sm text-slate-500 mt-1">
              Operator Interface • {currentShift} • {now.toISOString().split("T")[0]}
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Làm mới
          </Button>
        </div>

        {/* Filter Section */}
        <Card className="p-4">
          <div className="grid grid-cols-5 gap-3 items-end">
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">Mã Thiết Bị</label>
              <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  {Array.from(new Set(tasks.map(t => JSON.stringify({ id: t.equipmentId, name: t.equipmentName }))))
                    .map(str => {
                      const eq = JSON.parse(str)
                      return (
                        <SelectItem key={eq.id} value={eq.id}>{eq.name}</SelectItem>
                      )
                    })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">Công Đoạn</label>
              <Select value={processFilter} onValueChange={setProcessFilter}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  {processes.map(process => (
                    <SelectItem key={process} value={process}>{process}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">Mã Nhiệm Vụ</label>
              <Input
                placeholder="Tìm mã JOB..."
                value={taskCodeFilter}
                onChange={(e) => setTaskCodeFilter(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">Trạng Thái</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="pending">Chờ thực hiện</SelectItem>
                  <SelectItem value="in-progress">Đang thực hiện</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white flex-1 gap-1">
                <RefreshCw className="h-4 w-4" />
                Lọc
              </Button>
              <Button 
                variant="outline" 
                className="gap-1"
                onClick={() => {
                  setEquipmentFilter("all")
                  setProcessFilter("all")
                  setTaskCodeFilter("")
                  setStatusFilter("all")
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Đặt lại
              </Button>
            </div>
          </div>
        </Card>

        {/* Task List Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Danh sách nhiệm vụ ({filteredTasks.length})
          </h2>
          <div className="flex gap-1">
            <Button 
              size="icon" 
              variant={viewMode === "list" ? "default" : "outline"}
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button 
              size="icon" 
              variant={viewMode === "grid" ? "default" : "outline"}
              onClick={() => setViewMode("grid")}
            >
              <Grid3x3 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Task Table */}
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">STT</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Mã Nhiệm Vụ</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Mã Thiết Bị</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Mã Sản Phẩm</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Công Đoạn</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-600 text-xs uppercase">Sản Lượng</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Ngày Bắt Đầu</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Ngày Kết Thúc</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Ưu Tiên</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Tiến Độ</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task, index) => {
                const progress = getProgress(task.status, index)
                const priority = getPriorityBadge(task.status, index)
                return (
                  <tr key={task._id || task.id || `task-${index}`} className="border-b hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-700 font-medium">{index + 1}</td>
                    <td className="px-4 py-3">
                      <button 
                        onClick={() => handleView(task)}
                        className="text-blue-600 hover:underline font-mono text-xs font-semibold"
                      >
                        {task.jobId}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{task.equipmentName}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{task.productCode}</td>
                    <td className="px-4 py-3 text-slate-700">{task.process}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{task.targetQuantity.toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-600">{task.startDate}</td>
                    <td className="px-4 py-3 text-slate-600">{task.endDate}</td>
                    <td className="px-4 py-3">
                      <Badge 
                        variant="outline" 
                        className={cn("text-xs font-medium", priority.color)}
                      >
                        {priority.icon} {priority.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-24">
                        <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={cn(
                              "h-full transition-all",
                              progress === 0 ? "bg-gray-300" :
                              progress < 100 ? "bg-blue-400" : "bg-green-500"
                            )}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-600 w-8 text-right">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getActionButton(task, index)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {/* View Dialog (Hình 1 & 2) */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
          <DialogHeader className="bg-slate-700 text-white px-6 py-4">
            <DialogTitle className="text-base font-semibold">
              Chi tiết: {selectedTask?.jobId}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Thông tin chi tiết nhiệm vụ sản xuất được phân công
            </DialogDescription>
          </DialogHeader>
          
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Thông tin nhiệm vụ</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 uppercase">Mã nhiệm vụ</p>
                  <p className="text-sm font-semibold text-blue-600">{selectedTask?.jobId}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Trạng thái</p>
                  <Badge 
                    variant="outline"
                    className={cn(
                      "mt-1",
                      selectedTask?.status === "pending" ? "border-amber-400 bg-amber-50 text-amber-700" :
                      selectedTask?.status === "in-progress" ? "border-blue-400 bg-blue-50 text-blue-700" :
                      "border-green-400 bg-green-50 text-green-700"
                    )}
                  >
                    <span className="mr-1">●</span>
                    {selectedTask?.status === "pending" ? "Chờ thực hiện" :
                     selectedTask?.status === "in-progress" ? "Đang thực hiện" : "Hoàn thành"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Mã thiết bị</p>
                  <p className="text-sm font-medium text-slate-800">{selectedTask?.equipmentName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Mã sản phẩm</p>
                  <p className="text-sm font-medium text-slate-800">{selectedTask?.productCode}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Công đoạn</p>
                  <p className="text-sm font-medium text-slate-800">{selectedTask?.process}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Sản lượng</p>
                  <p className="text-sm font-medium text-slate-800">{selectedTask?.targetQuantity.toLocaleString()} sp</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Ngày bắt đầu</p>
                  <p className="text-sm font-medium text-blue-600">{selectedTask?.startDate}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Ngày kết thúc</p>
                  <p className="text-sm font-medium text-blue-600">{selectedTask?.endDate}</p>
                </div>
              </div>
            </div>

            {/* Warning for pending tasks */}
            {selectedTask?.status === "pending" && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">
                  Sau khi bấm "<span className="font-semibold text-blue-600">Bắt đầu</span>", nhiệm vụ chuyển sang <span className="font-semibold text-blue-600">Đang thực hiện</span>.
                </p>
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex justify-end gap-3 pt-2 border-t">
              <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
                Hủy
              </Button>
              {selectedTask?.status === "pending" && (
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                  onClick={() => {
                    setViewDialogOpen(false)
                    confirmStartProduction()
                  }}
                >
                  <Play className="h-4 w-4" />
                  Bắt đầu sản xuất
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task Detail Dialog - displayed when clicking "Bắt đầu" */}
      <TaskDetailDialog
        task={selectedTask || null}
        open={startDialogOpen}
        onOpenChange={setStartDialogOpen}
        mode={dialogMode}
        onStart={confirmStartProduction}
        onUpdate={openUpdateFromSuccess}
      />

      {/* Success Notification Dialog */}
      <StartSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        jobId={selectedTask?.jobId || ""}
        machineName={selectedTask?.equipmentName || ""}
        onUpdateProduction={openUpdateFromSuccess}
      />

      {/* Production Update Dialog (Hình 4) */}
      <Dialog open={updateDialogOpen} onOpenChange={(open) => { if (!open) setIsRunning(false); setUpdateDialogOpen(open) }}>
        <DialogContent className="sm:max-w-6xl max-h-[95vh] overflow-y-auto p-0">
          {/* Header */}
          <DialogHeader className="bg-slate-800 text-white px-6 py-3 sticky top-0 z-10">
            <div className="flex items-center gap-4 w-full justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => { setIsRunning(false); setUpdateDialogOpen(false) }} className="text-slate-300 hover:text-white flex items-center gap-1 text-sm">
                  <ArrowLeft className="h-4 w-4" />
                  Chọn Nhiệm Vụ SX
                </button>
                <span className="text-slate-400">/</span>
                <DialogTitle className="font-medium text-white m-0">Cập Nhật Sản Xuất</DialogTitle>
              </div>
              <Badge className="bg-blue-600 text-white font-mono">{selectedTask?.jobId}</Badge>
            </div>
            <DialogDescription className="text-slate-400 mt-2">
              Cập nhật tiến độ sản xuất, số lượng lỗi, và nguyên nhân dừng máy
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6">
            {/* Status bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="border-green-400 bg-green-50 text-green-700 gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  Đang gia công
                </Badge>
                <Badge variant="outline" className="font-mono">{formatTime(runningTime)}</Badge>
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Mã thiết bị</Label>
                <Input value={selectedTask?.equipmentName || ""} readOnly className="mt-1 bg-slate-700 text-white border-slate-600" />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Mã nhiệm vụ</Label>
                <Input value={selectedTask?.jobId || ''} readOnly className="mt-1 bg-blue-600 text-white border-blue-500" />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Mã sản phẩm</Label>
                <Input value={selectedTask?.productCode || ""} readOnly className="mt-1 bg-slate-700 text-white border-slate-600" />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Sản lượng mục tiêu</Label>
                <Input value={selectedTask?.targetQuantity || 0} readOnly className="mt-1 bg-slate-100" />
              </div>
            </div>

            {/* Production metrics */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Sản lượng theo mẻ</Label>
                <Input 
                  type="number" 
                  value={updateForm.batchQuantity}
                  onChange={(e) => setUpdateForm(f => ({ ...f, batchQuantity: parseInt(e.target.value) || 0 }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Sản lượng cộng dồn</Label>
                <Input 
                  type="number"
                  value={updateForm.cumulativeQuantity}
                  onChange={(e) => setUpdateForm(f => ({ ...f, cumulativeQuantity: parseInt(e.target.value) || 0 }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Trạng thái máy</Label>
                <Badge variant="outline" className="mt-1 border-green-400 bg-green-50 text-green-700 w-full justify-center py-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                  Đang gia công
                </Badge>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Tổng TG chạy</Label>
                <div className="mt-1 bg-green-600 text-white text-center py-2 rounded-md font-mono font-bold">
                  {formatTime(runningTime)}
                </div>
              </div>
            </div>

            {/* More metrics */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">SL chênh lệch</Label>
                <Input value={selectedTask?.targetQuantity ? selectedTask.targetQuantity - updateForm.cumulativeQuantity : 0} readOnly className="mt-1 bg-slate-100" />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Tiến độ (%)</Label>
                <Input value={selectedTask?.targetQuantity ? ((updateForm.cumulativeQuantity / selectedTask.targetQuantity) * 100).toFixed(1) : 0} readOnly className="mt-1 bg-slate-100" />
              </div>
              <div>
                <Label className="text-xs text-slate-500">TG chờ</Label>
                <div className="mt-1 bg-amber-100 text-amber-700 text-center py-2 rounded-md font-mono font-bold border border-amber-300">
                  00:00:00
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">TG sự cố</Label>
                <div className="mt-1 bg-red-100 text-red-600 text-center py-2 rounded-md font-mono font-bold border border-red-300">
                  00:00:00
                </div>
              </div>
            </div>

            {/* OEE Metrics Dashboard */}
            <div className="grid grid-cols-4 gap-4">
              <OEEMetricsCard
                label="OEE Tổng Thể"
                value={oeeMetrics.oee}
                unit="%"
                type="oee"
                target={85}
              />
              <OEEMetricsCard
                label="Tỷ Lệ Sẵn Sàng (A)"
                value={oeeMetrics.availability}
                unit="%"
                type="availability"
                target={85}
              />
              <OEEMetricsCard
                label="Hiệu Suất (P)"
                value={oeeMetrics.performance}
                unit="%"
                type="performance"
                target={90}
              />
              <OEEMetricsCard
                label="Chất Lượng (Q)"
                value={oeeMetrics.quality}
                unit="%"
                type="quality"
                target={98}
              />
            </div>

            {/* NG and Stoppage sections */}
            <div className="grid grid-cols-2 gap-6">
              {/* Cập nhật NG */}
              <Card className="p-4">
                <h3 className="font-semibold text-center mb-4">Cập nhật NG</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Số lượng NG</Label>
                    <Input 
                      type="number" 
                      value={updateForm.ngQuantity}
                      onChange={(e) => setUpdateForm(f => ({ ...f, ngQuantity: parseInt(e.target.value) || 0 }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Tỉ lệ NG (%)</Label>
                    <Input value={updateForm.cumulativeQuantity > 0 ? ((updateForm.ngQuantity / updateForm.cumulativeQuantity) * 100).toFixed(1) : 0} readOnly className="mt-1 bg-slate-100" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Số lượng NG</Label>
                    <Input 
                      type="number"
                      placeholder="Nhập số lượng"
                      value={ngEntryForm.quantity}
                      onChange={(e) => setNgEntryForm(f => ({ ...f, quantity: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Nguyên nhân NG</Label>
                    <Select value={ngEntryForm.reason} onValueChange={(value) => setNgEntryForm(f => ({ ...f, reason: value }))}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Chọn nguyên nhân" />
                      </SelectTrigger>
                      <SelectContent>
                        {ngReasonsData.map((r: any, idx) => (
                          <SelectItem key={idx} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end mb-4">
                  <Button variant="outline" size="sm" className="gap-1" onClick={handleAddNgEntry}>
                    <Plus className="h-4 w-4" />
                    Thêm mới
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 text-left">STT</th>
                        <th className="px-3 py-2 text-left">Thời gian</th>
                        <th className="px-3 py-2 text-left">Số lượng</th>
                        <th className="px-3 py-2 text-left">Nguyên nhân</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ngEntries.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                        </tr>
                      )}
                      {ngEntries.map((entry, idx) => (
                        <tr key={entry.id} className="border-t hover:bg-slate-50">
                          <td className="px-3 py-2">{idx + 1}</td>
                          <td className="px-3 py-2">{entry.time}</td>
                          <td className="px-3 py-2">{entry.quantity}</td>
                          <td className="px-3 py-2">{entry.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Nguyên nhân ngừng máy */}
              <Card className="p-4">
                <h3 className="font-semibold text-center mb-4">Nguyên nhân ngừng máy</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Khoảng dừng (IoT)</Label>
                    <Select value={updateForm.stoppageInterval} onValueChange={(value) => setUpdateForm(f => ({ ...f, stoppageInterval: value }))}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="-- Chọn khoảng dừng --" />
                      </SelectTrigger>
                      <SelectContent>
                        {iotStoppageIntervals.map((interval, idx) => (
                          <SelectItem key={idx} value={interval}>{interval}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Nguyên nhân</Label>
                    <Select value={updateForm.stoppageReason} onValueChange={(value) => setUpdateForm(f => ({ ...f, stoppageReason: value }))}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Chọn nguyên nhân" />
                      </SelectTrigger>
                      <SelectContent>
                        {stoppageReasonsData.map((r: any, idx) => (
                          <SelectItem key={idx} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end mb-4">
                  <Button variant="outline" size="sm" className="gap-1" onClick={handleAddStoppageEntry}>
                    <Plus className="h-4 w-4" />
                    Thêm mới
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 text-left">STT</th>
                        <th className="px-3 py-2 text-left">Thời gian khai báo</th>
                        <th className="px-3 py-2 text-left">Khoảng dừng</th>
                        <th className="px-3 py-2 text-left">Nguyên nhân</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stoppageEntries.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                        </tr>
                      )}
                      {stoppageEntries.map((entry, idx) => (
                        <tr key={entry.id} className="border-t hover:bg-slate-50">
                          <td className="px-3 py-2">{idx + 1}</td>
                          <td className="px-3 py-2">{entry.time}</td>
                          <td className="px-3 py-2 font-mono text-xs">{entry.interval}</td>
                          <td className="px-3 py-2">{entry.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-center py-4">
              <Button 
                variant="outline" 
                className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                onClick={() => setPauseDialogOpen(true)}
              >
                <Pause className="h-4 w-4" />
                Tạm dừng sản xuất
              </Button>
              <Button 
                variant="outline" 
                className="gap-2 border-red-300 text-red-700 hover:bg-red-50"
                onClick={() => setIncidentDialogOpen(true)}
              >
                <AlertCircle className="h-4 w-4" />
                Gọi sự cố
              </Button>
              <Button 
                variant="outline" 
                className="gap-2 border-green-300 text-green-700 hover:bg-green-50"
                onClick={() => setCompleteDialogOpen(true)}
              >
                <CheckCircle className="h-4 w-4" />
                Kết thúc nhiệm vụ
              </Button>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => { setIsRunning(false); setUpdateDialogOpen(false) }} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </Button>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2" onClick={handleSaveUpdate}>
                <Save className="h-4 w-4" />
                Lưu cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pause Production Modal */}
      <Dialog open={pauseDialogOpen} onOpenChange={setPauseDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="bg-amber-700 text-white px-6 py-4 -mx-6 -mt-6">
            <DialogTitle className="text-white">Tạm dừng sản xuất</DialogTitle>
            <DialogDescription className="text-amber-100">
              Máy sẽ tạm dừng, thời gian chạy sẽ dừng lại
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Lý do</Label>
              <Select value={pauseForm.reason} onValueChange={(value) => setPauseForm(f => ({ ...f, reason: value }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Chọn lý do --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="break">Nghỉ giữa ca</SelectItem>
                  <SelectItem value="material">Thiếu NVL</SelectItem>
                  <SelectItem value="quality">Chờ kiểm tra CL</SelectItem>
                  <SelectItem value="maintenance">Vệ sinh máy</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Ghi chú</Label>
              <Textarea 
                value={pauseForm.notes}
                onChange={(e) => setPauseForm(f => ({ ...f, notes: e.target.value }))}
                className="mt-1"
                placeholder="Tùy chọn..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setPauseDialogOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-amber-600 hover:bg-amber-700 text-white gap-2"
              onClick={handlePauseProduction}
            >
              Xác nhận
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Incident Modal */}
      <Dialog open={incidentDialogOpen} onOpenChange={setIncidentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="bg-red-700 text-white px-6 py-4 -mx-6 -mt-6">
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Gọi sự cố
            </DialogTitle>
            <DialogDescription className="text-red-100 mt-1">
              Báo cáo sự cố để hệ thống xử lý ngay lập tức
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 my-4">
            <p className="text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 inline mr-2" />
              Hệ thống sẽ dừng máy và thông báo bộ phận kỹ thuật ngay.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label>Loại s��� cố</Label>
              <Select value={incidentForm.type} onValueChange={(value) => setIncidentForm(f => ({ ...f, type: value }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Chọn loại --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mechanical">Hỏng hóc cơ khí</SelectItem>
                  <SelectItem value="electrical">Lỗi điện / điều khiển</SelectItem>
                  <SelectItem value="jam">Kẹt phôi</SelectItem>
                  <SelectItem value="leak">Rò rỉ dầu</SelectItem>
                  <SelectItem value="cnc">Lỗi CNC</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Mô tả</Label>
              <Textarea 
                value={incidentForm.description}
                onChange={(e) => setIncidentForm(f => ({ ...f, description: e.target.value }))}
                className="mt-1"
                placeholder="Mô tả chi tiết..."
              />
            </div>

            <div>
              <Label>Mức độ</Label>
              <Select value={incidentForm.severity} onValueChange={(value) => setIncidentForm(f => ({ ...f, severity: value }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Chọn mức độ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                      Bình thường
                    </span>
                  </SelectItem>
                  <SelectItem value="serious">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                      Nghiêm trọng
                    </span>
                  </SelectItem>
                  <SelectItem value="critical">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Khẩn cấp
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setIncidentDialogOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-red-600 hover:bg-red-700 text-white gap-2"
              onClick={handleReportIncident}
            >
              <AlertTriangle className="h-4 w-4" />
              Gửi cảnh báo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complete Task Modal */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Xác Nhận Kết Thúc</DialogTitle>
            <DialogDescription>
              Kiểm tra lại thông tin trước khi kết thúc nhiệm vụ
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">JOB ID</p>
                <p className="font-semibold text-blue-600">{selectedTask?.jobId}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">THIẾT BỊ</p>
                <p className="font-semibold text-slate-700">{selectedTask?.equipmentName}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">SL THỰC TẾ</p>
                <p className="font-semibold text-green-600">{updateForm.cumulativeQuantity}</p>
              </div>
              <div className="bg-red-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">SỐ LƯỢNG NG</p>
                <p className="font-semibold text-red-600">{updateForm.ngQuantity}</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg col-span-2">
                <p className="text-xs text-slate-500 uppercase mb-1">THỜI GIAN CHẠY</p>
                <p className="font-mono font-bold text-blue-600">{formatTime(runningTime)}</p>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                <AlertTriangle className="h-4 w-4 inline mr-2" />
                Sau khi xác nhận, lệnh sẽ chuyển sang trạng thái Hoàn thành.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-red-600 hover:bg-red-700 text-white gap-2"
              onClick={handleCompleteTask}
            >
              <CheckCircle className="h-4 w-4" />
              Xác nhận & Báo công
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion Success Modal */}
      <Dialog open={completionSuccessDialogOpen} onOpenChange={setCompletionSuccessDialogOpen}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader className="sr-only">
            <DialogTitle>Kết thúc thành công</DialogTitle>
            <DialogDescription>Nhiệm vụ sản xuất đã hoàn thành thành công</DialogDescription>
          </DialogHeader>
          <div className="py-8">
            <div className="flex justify-center mb-4">
              <div className="bg-yellow-100 p-4 rounded-full">
                <PartyPopper className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold mb-2">Kết thúc thành công!</h2>
            <p className="text-slate-600 mb-6">Dữ liệu đã được lưu.</p>
            
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="font-mono font-semibold text-blue-600">
                {selectedTask?.jobId} · {selectedTask?.equipmentName}
              </p>
            </div>

            <Button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2"
              onClick={handleReturnToList}
            >
              <ArrowLeft className="h-4 w-4" />
              Quay về danh sách
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
