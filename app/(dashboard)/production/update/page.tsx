"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { masterDataApi } from "@/lib/api/master-data.api"
import { productionApi } from "@/lib/api/production.api"
import { useProductionTasks, useWorkShifts, useUpdateTask, usePauseTask, useResumeTask } from "@/features/production/hooks/useProductionTasks"
import { useStoppageReasons } from "@/features/master-data/hooks/useMasterData"
import type { ProductionProgressUpdate } from "@/lib/types"
import { Plus, Search, RefreshCw, Clock, CheckCircle2, AlertCircle, Pause, Play, ArrowLeft, Save, AlertTriangle, PartyPopper } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { OEEMetricsCard } from "@/features/production/components/oee-metrics-card"
import { getNgReasons } from "@/lib/api/ng-reasons.api"


export default function ProductionUpdatePage() {
  const router = useRouter()
  
  // API Hooks
  const { data: tasks = [], isLoading: loadingTasks, refetch } = useProductionTasks()
  console.log("DEBUG: Production Update Tasks from API:", tasks);
  const { data: stoppageReasons = [] } = useStoppageReasons()
  const { data: workShifts = [] } = useWorkShifts()
  const updateMutation = useUpdateTask()
  const pauseMutation = usePauseTask()
  const resumeMutation = useResumeTask()

  // Data states for the complex popup
  const [ngReasonsData, setNgReasonsData] = useState<any[]>([])
  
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

  // Timer state
  const [runningTime, setRunningTime] = useState(0)
  const [isRunning, setIsRunning] = useState(false)

  // NG entries
  const [ngEntries, setNgEntries] = useState<Array<{ id: string; time: string; quantity: number; reason: string; note: string }>>([])
  
  // Separate form states for the popup components
  const [ngEntryForm, setNgEntryForm] = useState({ quantity: "", reason: "", note: "" })
  const [incidentForm, setIncidentForm] = useState({ type: "", description: "", severity: "normal" })
  const [pauseForm, setPauseForm] = useState({ reason: "", notes: "" })
  
  // Dialog visibility states for sub-modals
  const [incidentDialogOpen, setIncidentDialogOpen] = useState(false)
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false)
  const [completionSuccessDialogOpen, setCompletionSuccessDialogOpen] = useState(false)

  const [isHydrated, setIsHydrated] = useState(false)

  // List view state
  const [filterTaskCode, setFilterTaskCode] = useState("")
  const [filterEquipment, setFilterEquipment] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")

  // Detail modal state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<any | null>(null)
  
  // To store our manual updates just in local state for this session (or mock store)
  const [progressLogs, setProgressLogs] = useState<ProductionProgressUpdate[]>([])

  // Update form state
  const [updateForm, setUpdateForm] = useState({
    completedQuantity: "",
    ngQuantity: "",
    shift: "",
    stopReasonCode: "",
    stopReasonName: "",
    stopDuration: "",
    notes: "",
  })

  // Pause dialog state
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false)
  const [pauseReason, setPauseReason] = useState("")
  const [pauseNote, setPauseNote] = useState("")

  // Hydration effect
  useEffect(() => {
    setIsHydrated(true)
    getNgReasons().then(d => { if(Array.isArray(d)) setNgReasonsData(d) })
  }, [])

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isRunning) {
      interval = setInterval(() => {
        setRunningTime(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isRunning])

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
    const availability = (totalTime - stopageTime) > 0 ? ((runningTime) / (totalTime - stopageTime)) * 100 : 0

    // Calculate Performance (P) = (Actual Qty × Cycle Time) / Running Time
    // We'll use a mock cycle time or simplify
    const mockCycleTime = 60 // 60 seconds per item
    const performance = runningTime > 0 ? ((updateForm.completedQuantity ? parseInt(updateForm.completedQuantity) : 0) * mockCycleTime / runningTime) * 100 : 0

    // Calculate Quality (Q) = (Total Qty - NG Qty) / Total Qty
    const totalQty = parseInt(updateForm.completedQuantity) || 0
    const ngQty = parseInt(updateForm.ngQuantity) || 0
    const quality = totalQty > 0 ? ((totalQty - ngQty) / totalQty) * 100 : 100

    // Calculate OEE = A × P × Q
    const oee = (availability / 100) * (Math.min(performance, 100) / 100) * (quality / 100) * 100

    setOeeMetrics({
      availability: Math.min(availability, 100),
      performance: Math.min(performance, 100),
      quality: Math.min(quality, 100),
      oee: Math.min(oee, 100)
    })
  }, [runningTime, selectedTask, stoppageEntries, updateForm.completedQuantity, updateForm.ngQuantity])

  // Auto-open update dialog if navigated from "Start Production" success popup
  useEffect(() => {
    if (isHydrated) {
      const activeTaskStr = localStorage.getItem("currentActiveTask")
      if (activeTaskStr) {
        try {
          const task = JSON.parse(activeTaskStr)
          // Find the real task from our API data if it's loaded
          if (tasks.length > 0) {
            const apiTask = tasks.find((t: any) => t.id === task.id || t.jobId === task.jobId)
            if (apiTask) {
              handleTaskClick(apiTask)
              localStorage.removeItem("currentActiveTask")
            }
          }
        } catch (e) {
          console.error("Failed to parse currentActiveTask", e)
        }
      }
    }
  }, [isHydrated, tasks])

  // Filter tasks using useMemo to prevent infinite renders
  const filteredTasks = useMemo(() => {
    let filtered = tasks || []
    
    if (filterTaskCode) {
      filtered = filtered.filter((t: any) => 
        (t.jobId || "").toLowerCase().includes(filterTaskCode.toLowerCase())
      )
    }
    
    if (filterEquipment !== "all") {
      filtered = filtered.filter((t: any) => t.deviceName === filterEquipment || t.key === filterEquipment)
    }
    
    if (filterStatus !== "all") {
      filtered = filtered.filter((t: any) => t.status === filterStatus)
    }
    
    return filtered
  }, [tasks, filterTaskCode, filterEquipment, filterStatus])

  // Extract unique equipments for the dropdown
  const uniqueEquipments = Array.from(new Set(tasks.map((t: any) => t.deviceName))).filter(Boolean)

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleTaskClick = (task: any) => {
    setSelectedTask(task)
    setUpdateForm({
      completedQuantity: String(task.actualQuantity || 0),
      ngQuantity: String(task.ngQuantity || 0),
      shift: "Ca Sáng",
      stopReasonCode: "",
      stopReasonName: "",
      stopDuration: "0",
      notes: "",
    })
    
    // Map historical defects to ngEntries
    setNgEntries((task.defects || []).map((d: any) => ({
      id: d._id || `ng-${Date.now()}-${Math.random()}`,
      time: d.createdAt ? new Date(d.createdAt).toLocaleTimeString("vi-VN") : "-",
      quantity: d.quantity || 0,
      reason: d.reason || "-",
      note: d.note || ""
    })))

    setStoppageEntries([])
    
    // Calculate initial running time from actualStartTime (fallback to createdAt if missing for in-progress)
    let initialRunningTime = 0
    const startTimeSource = task.actualStartTime || (task.status === "in-progress" ? task.createdAt : null)
    
    if (startTimeSource) {
      const startTime = new Date(startTimeSource).getTime()
      const now = new Date().getTime()
      initialRunningTime = Math.max(0, Math.floor((now - startTime) / 1000))
    }
    
    setRunningTime(initialRunningTime)
    setIsRunning(task.status === "in-progress")
    setDetailDialogOpen(true)
  }

  const handleAddNgEntry = () => {
    const quantity = parseInt(ngEntryForm.quantity) || 0
    if (!quantity || !ngEntryForm.reason) return

    const newEntry = {
      id: `ng-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      quantity: quantity,
      reason: ngEntryForm.reason,
      note: ngEntryForm.note
    }
    setNgEntries([...ngEntries, newEntry])
    setNgEntryForm({ quantity: "", reason: "", note: "" })
    // Also update main form NG total
    setUpdateForm(f => ({ ...f, ngQuantity: String(parseInt(f.ngQuantity) + quantity) }))
  }

  const handleAddStoppageEntry = () => {
    if (!updateForm.stopReasonCode || !updateForm.stopDuration) return
    // Note: in the design popup, stoppageInterval is used, here we adapt
    const newEntry = {
      id: `stop-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      interval: "Manual Entry",
      reason: updateForm.stopReasonName,
    }
    setStoppageEntries([...stoppageEntries, newEntry])
  }

  const handleReportIncident = () => {
    if (!incidentForm.type) return
    setIsRunning(false)
    setIncidentDialogOpen(false)
    toast.error("Đã báo cáo sự cố!")
  }

  const handlePauseProduction = async () => {
    if (!pauseReason || !selectedTask) return
    try {
      await pauseMutation.mutateAsync({
        id: selectedTask._id || selectedTask.id,
        reason: pauseReason,
        note: pauseNote
      })
      setIsRunning(false)
      setPauseDialogOpen(false)
    } catch (e) {}
  }

  const handleSaveUpdate = async () => {
    if (!selectedTask) return

    const newUpdate: ProductionProgressUpdate = {
      id: String(Date.now()),
      timestamp: new Date().toLocaleString("vi-VN"),
      jobId: selectedTask.jobId,
      equipmentName: selectedTask.equipmentName,
      productCode: selectedTask.productCode,
      process: selectedTask.process,
      shift: updateForm.shift || "Ca Sáng",
      completedQuantity: parseInt(updateForm.completedQuantity) || 0,
      ngQuantity: parseInt(updateForm.ngQuantity) || 0,
      stopReasonCode: updateForm.stopReasonCode,
      stopReasonName: updateForm.stopReasonName,
      stopDuration: parseInt(updateForm.stopDuration) || 0,
      notes: updateForm.notes,
    }

    try {
      await updateMutation.mutateAsync({
        id: selectedTask._id || selectedTask.id,
        dto: {
          ...selectedTask,
          actualQuantity: (selectedTask.actualQuantity || 0) + newUpdate.completedQuantity,
          ngQuantity: (selectedTask.ngQuantity || 0) + newUpdate.ngQuantity,
          status: (selectedTask.actualQuantity || 0) + newUpdate.completedQuantity >= selectedTask.targetQuantity ? 'completed' : 'in-progress',
          defects: ngEntries.map(e => ({
            jobId: selectedTask.jobId,
            deviceId: selectedTask.key || selectedTask.deviceId,
            quantity: e.quantity,
            reason: e.reason,
            note: e.note,
            shiftName: updateForm.shift || (selectedTask.shifts[0] ? selectedTask.shifts[0].shiftName : ''),
            operator: (selectedTask.shifts[0] && selectedTask.shifts[0].employeeName) ? selectedTask.shifts[0].employeeName[0] : ''
          }))
        }
      })
      
      setProgressLogs(prev => [newUpdate, ...prev])
      setDetailDialogOpen(false)
      refetch() 
    } catch (error) {
      console.error("Failed to save update", error)
    }
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-slate-900">Cập nhật tiến độ sản xuất</h1>
          <p className="text-sm text-slate-600">Quản lý và cập nhật tiến độ sản xuất cho các nhiệm vụ</p>
        </div>

        {/* Filter Bar */}
        <div className="bg-card border p-4 rounded-lg">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground w-24">MÃ NHIỆM VỤ</span>
              <Input
                placeholder="Nhập mã JOB..."
                value={filterTaskCode}
                onChange={(e) => setFilterTaskCode(e.target.value)}
                className="w-40"
              />
            </div>

            {isHydrated && (
            <>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">THIẾT BỊ</span>
              <Select value={filterEquipment} onValueChange={setFilterEquipment}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  {uniqueEquipments.map((eqName: any) => (
                    <SelectItem key={eqName} value={eqName}>
                      {eqName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">TRẠNG THÁI</span>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="pending">Chờ thực hiện</SelectItem>
                  <SelectItem value="in-progress">Đang thực hiện</SelectItem>
                  <SelectItem value="completed">Đã hoàn thành</SelectItem>
                </SelectContent>
              </Select>
            </div>
            </>
            )}

            <Button className="bg-primary">
              <Search className="h-4 w-4 mr-2" />
              Lọc
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setFilterTaskCode("")
                setFilterEquipment("all")
                setFilterStatus("all")
              }}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>

            <span className="ml-auto text-sm text-muted-foreground font-medium">
              {filteredTasks.length} / {tasks.length} nhiệm vụ
            </span>
          </div>
        </div>

        {/* Tasks Table */}
        <div className="bg-card rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 hover:bg-slate-50">
                  <TableHead className="font-semibold text-slate-700 w-12 text-center">STT</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap">Thời gian</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap">Mã Nhiệm Vụ</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap">Thiết Bị</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap">Mã SP</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap">Công Đoạn</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap text-center">Trạng Thái</TableHead>
                  <TableHead className="font-semibold text-slate-700 w-24 text-center">Hành Động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingTasks ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Đang tải dữ liệu...
                    </TableCell>
                  </TableRow>
                ) : filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Không có nhiệm vụ nào
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task, idx) => {
                    const log = progressLogs.find(l => l.jobId === task.jobId)
                    return (
                      <TableRow key={task._id || task.id || `task-${idx}`} className="hover:bg-slate-50">
                        <TableCell className="text-sm text-slate-600 text-center">{idx + 1}</TableCell>
                        <TableCell className="text-sm text-slate-600 whitespace-nowrap">
                          {log?.timestamp || (task.updatedAt ? format(new Date(task.updatedAt), "dd/MM HH:mm") : "-")}
                        </TableCell>
                        <TableCell>
                          <span className="text-primary font-mono font-semibold text-sm">
                            {task.jobId}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600 whitespace-nowrap">{task.deviceName}</TableCell>
                        <TableCell className="text-sm text-slate-600 whitespace-nowrap">{task.productId}</TableCell>
                        <TableCell className="text-sm text-slate-600 whitespace-nowrap">{task.process}</TableCell>
                        <TableCell className="text-center">
                          <Badge 
                            variant="outline" 
                            className={cn(
                              task.status === "completed" && "bg-status-completed text-status-completed-foreground border-status-completed/20",
                              task.status === "in-progress" && "bg-status-running text-status-running-foreground border-status-running/20",
                              task.status === "paused" && "bg-amber-100 text-amber-700 border-amber-200",
                              task.status === "pending" && "bg-status-idle text-status-idle-foreground border-status-idle/20"
                            )}>
                            {task.status === 'completed' ? 'Đã hoàn thành' : 
                             task.status === 'in-progress' ? 'Đang thực hiện' : 
                             task.status === 'paused' ? 'Đang tạm dừng' : 'Chờ thực hiện'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            {task.status === "in-progress" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  onClick={() => handleTaskClick(task)}
                                >
                                  <Clock className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                  onClick={() => {
                                    setSelectedTask(task)
                                    setPauseReason("")
                                    setPauseNote("")
                                    setPauseDialogOpen(true)
                                  }}
                                >
                                  <Pause className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            {task.status === "paused" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                onClick={() => {
                                  const taskId = task._id || task.id;
                                  if (taskId) resumeMutation.mutate(taskId);
                                }}
                                disabled={resumeMutation.isPending}
                              >
                                {resumeMutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Production Update Dialog (Hình 4) */}
      <Dialog open={detailDialogOpen} onOpenChange={(open) => { if (!open) setIsRunning(false); setDetailDialogOpen(open) }}>
        <DialogContent className="sm:max-w-6xl max-h-[95vh] overflow-y-auto p-0 border-none">
          {/* Header */}
          <DialogHeader className="bg-slate-800 text-white px-6 py-3 sticky top-0 z-10 rounded-t-lg">
            <div className="flex items-center gap-4 w-full justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => { setIsRunning(false); setDetailDialogOpen(false) }} className="text-slate-300 hover:text-white flex items-center gap-1 text-sm transition-colors">
                  <ArrowLeft className="h-4 w-4" />
                  Chọn Nhiệm Vụ SX
                </button>
                <span className="text-slate-400">/</span>
                <DialogTitle className="font-medium text-white m-0">Cập Nhật Sản Xuất</DialogTitle>
              </div>
              <Badge className="bg-blue-600 text-white font-mono px-3 py-1">{selectedTask?.jobId}</Badge>
            </div>
            <DialogDescription className="text-slate-400 mt-2">
              Cập nhật tiến độ sản xuất, số lượng lỗi, và nguyên nhân dừng máy
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6 bg-slate-50/30">
            {/* Status bar */}
            <div className="flex items-center justify-between bg-white p-3 rounded-lg border shadow-sm">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className={cn(
                  "gap-1.5 px-3 py-1",
                  selectedTask?.status === "paused" ? "border-amber-400 bg-amber-50 text-amber-700" : "border-green-400 bg-green-50 text-green-700"
                )}>
                  <span className={cn("w-2 h-2 rounded-full", selectedTask?.status === "paused" ? "bg-amber-500" : "bg-green-500 animate-pulse")} />
                  {selectedTask?.status === "paused" ? "Đang tạm nghỉ" : "Đang gia công"}
                </Badge>
                <div className="h-4 w-[1px] bg-slate-200 mx-1" />
                <Badge variant="outline" className="font-mono bg-slate-50 text-slate-700 border-slate-200 px-3 py-1 text-sm">
                  <Clock className="h-3.5 w-3.5 mr-1.5 text-slate-400" />
                  {formatTime(runningTime)}
                </Badge>
              </div>
              <div className="text-xs text-slate-500 font-medium italic">
                Cập nhật lần cuối: {new Date().toLocaleTimeString('vi-VN')}
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Mã thiết bị</Label>
                <Input value={selectedTask?.deviceName || ""} readOnly className="bg-slate-100/50 border-slate-200 font-medium" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Mã nhiệm vụ</Label>
                <Input value={selectedTask?.jobId || ''} readOnly className="bg-blue-50/50 text-blue-700 border-blue-200 font-bold" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Mã sản phẩm</Label>
                <Input value={selectedTask?.productId || ""} readOnly className="bg-slate-100/50 border-slate-200 font-medium" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Sản lượng mục tiêu</Label>
                <Input value={selectedTask?.targetQuantity || 0} readOnly className="bg-slate-50 border-slate-200 font-bold text-slate-900" />
              </div>
            </div>

            {/* Production metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border shadow-sm">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Sản lượng theo mẻ</Label>
                <Input 
                  type="number" 
                  value={updateForm.stopDuration} // Using stopDuration as a placeholder or mapping
                  onChange={(e) => setUpdateForm(f => ({ ...f, stopDuration: e.target.value }))}
                  className="border-slate-300 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Sản lượng hoàn thành</Label>
                <Input 
                  type="number"
                  value={updateForm.completedQuantity}
                  onChange={(e) => setUpdateForm(f => ({ ...f, completedQuantity: e.target.value }))}
                  className="border-slate-300 focus:ring-blue-500 font-bold text-blue-600"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Trạng thái máy</Label>
                <div className={cn(
                  "flex items-center justify-center p-2 rounded-md border text-xs font-bold gap-2",
                  selectedTask?.status === "paused" ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-green-50 border-green-200 text-green-700"
                )}>
                  <span className={cn("w-2 h-2 rounded-full", selectedTask?.status === "paused" ? "bg-amber-500" : "bg-green-500")} />
                  {selectedTask?.status === "paused" ? "ĐANG TẠM DỪNG" : "ĐANG GIA CÔNG"}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Tổng TG chạy</Label>
                <div className="bg-slate-900 text-white text-center py-2 rounded-md font-mono font-bold text-lg shadow-inner">
                  {formatTime(runningTime)}
                </div>
              </div>
            </div>

            {/* Calculated Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center">
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">SL chênh lệch</span>
                <span className="text-xl font-bold text-slate-800">
                  {selectedTask?.targetQuantity ? selectedTask.targetQuantity - (parseInt(updateForm.completedQuantity) || 0) : 0}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col items-center">
                <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">Tiến độ (%)</span>
                <span className="text-xl font-bold text-blue-600">
                  {selectedTask?.targetQuantity ? (((parseInt(updateForm.completedQuantity) || 0) / selectedTask.targetQuantity) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 flex flex-col items-center">
                <span className="text-[10px] text-amber-600 uppercase font-bold mb-1">TG chờ</span>
                <span className="text-xl font-mono font-bold text-amber-700">00:00:00</span>
              </div>
              <div className="bg-red-50 p-3 rounded-lg border border-red-200 flex flex-col items-center">
                <span className="text-[10px] text-red-600 uppercase font-bold mb-1">TG sự cố</span>
                <span className="text-xl font-mono font-bold text-red-600">00:00:00</span>
              </div>
            </div>

            {/* OEE Metrics Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Cập nhật NG */}
              <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <span className="p-1.5 bg-red-100 text-red-600 rounded-md">NG</span>
                    Cập nhật NG
                  </h3>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Tổng tỉ lệ NG</p>
                    <p className="text-lg font-bold text-red-600">
                      {parseInt(updateForm.completedQuantity) > 0 ? ((parseInt(updateForm.ngQuantity) / parseInt(updateForm.completedQuantity)) * 100).toFixed(1) : 0}%
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Số lượng NG</Label>
                    <Input 
                      type="number"
                      placeholder="Nhập SL..."
                      value={ngEntryForm.quantity}
                      onChange={(e) => setNgEntryForm(f => ({ ...f, quantity: e.target.value }))}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Nguyên nhân NG</Label>
                    <Select value={ngEntryForm.reason} onValueChange={(value) => setNgEntryForm(f => ({ ...f, reason: value }))}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Chọn lý do" />
                      </SelectTrigger>
                      <SelectContent>
                        {ngReasonsData.map((r: any, idx) => (
                          <SelectItem key={idx} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 col-span-2">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Ghi chú lỗi (NG)</Label>
                    <Input 
                      placeholder="Nhập ghi chú chi tiết..."
                      value={ngEntryForm.note}
                      onChange={(e) => setNgEntryForm(f => ({ ...f, note: e.target.value }))}
                      className="h-9"
                    />
                  </div>
                </div>
                <Button variant="outline" size="sm" className="w-full gap-2 border-dashed border-slate-300 hover:bg-slate-50" onClick={handleAddNgEntry}>
                  <Plus className="h-4 w-4" />
                  Ghi nhận NG
                </Button>

                <div className="border rounded-lg overflow-hidden mt-4">
                  <Table className="w-full text-xs">
                    <TableHeader className="bg-slate-100">
                      <TableRow>
                        <TableHead className="px-3 h-10 text-slate-800 font-bold border-b">STT</TableHead>
                        <TableHead className="px-3 h-10 text-slate-800 font-bold border-b">Thời gian</TableHead>
                        <TableHead className="px-3 h-10 text-slate-800 font-bold border-b">Số lượng</TableHead>
                        <TableHead className="px-3 h-10 text-slate-800 font-bold border-b">Nguyên nhân</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ngEntries.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-20 text-center text-slate-400">Chưa có dữ liệu NG</TableCell>
                        </TableRow>
                      ) : (
                        ngEntries.map((entry, idx) => (
                          <TableRow key={entry.id} className="hover:bg-slate-50">
                            <TableCell className="px-3 py-2 font-medium">{idx + 1}</TableCell>
                            <TableCell className="px-3 py-2 text-slate-500">{entry.time}</TableCell>
                            <TableCell className="px-3 py-2 font-bold text-red-600">{entry.quantity}</TableCell>
                            <TableCell className="px-3 py-2">{entry.reason}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Nguyên nhân ngừng máy */}
              <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <span className="p-1.5 bg-amber-100 text-amber-600 rounded-md">STOP</span>
                    Lịch sử dừng máy
                  </h3>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Tổng thi gian dừng</p>
                    <p className="text-lg font-bold text-amber-600">00:00:00</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Khoảng dừng (IoT)</Label>
                    <Select value={updateForm.stopReasonCode} onValueChange={(value) => setUpdateForm(f => ({ ...f, stopReasonCode: value }))}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="-- Chọn khoảng --" />
                      </SelectTrigger>
                      <SelectContent>
                        {iotStoppageIntervals.map((interval, idx) => (
                          <SelectItem key={idx} value={interval}>{interval}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Lý do dừng</Label>
                    <Select value={updateForm.stopReasonName} onValueChange={(value) => setUpdateForm(f => ({ ...f, stopReasonName: value }))}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Chọn lý do" />
                      </SelectTrigger>
                      <SelectContent>
                        {(stoppageReasons as any[]).map((r: any, idx) => (
                          <SelectItem key={idx} value={r.name || r.reasonName}>{r.name || r.reasonName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="w-full gap-2 border-dashed border-slate-300 hover:bg-slate-50" onClick={handleAddStoppageEntry}>
                  <Plus className="h-4 w-4" />
                  Khai báo dừng
                </Button>

                <div className="border rounded-lg overflow-hidden mt-4">
                  <Table className="w-full text-xs">
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="px-3 h-8 text-slate-500">STT</TableHead>
                        <TableHead className="px-3 h-8 text-slate-500">Thời gian</TableHead>
                        <TableHead className="px-3 h-8 text-slate-500">Khoảng dừng</TableHead>
                        <TableHead className="px-3 h-8 text-slate-500">Lý do</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stoppageEntries.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-20 text-center text-slate-400">Chưa ghi nhận khoảng dừng</TableCell>
                        </TableRow>
                      ) : (
                        stoppageEntries.map((entry, idx) => (
                          <TableRow key={entry.id} className="hover:bg-slate-50">
                            <TableCell className="px-3 py-2 font-medium">{idx + 1}</TableCell>
                            <TableCell className="px-3 py-2 text-slate-500">{entry.time}</TableCell>
                            <TableCell className="px-3 py-2 font-mono text-amber-600">{entry.interval}</TableCell>
                            <TableCell className="px-3 py-2 font-medium">{entry.reason}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap gap-4 justify-center py-6 border-y border-slate-100 mt-4">
              {selectedTask?.status === 'paused' ? (
                <Button 
                  variant="outline" 
                  className="gap-2 h-12 px-6 border-blue-300 text-blue-700 hover:bg-blue-50 rounded-xl shadow-sm transition-all hover:scale-105"
                  disabled={resumeMutation.isPending}
                  onClick={async () => {
                    try {
                      await resumeMutation.mutateAsync(selectedTask._id || selectedTask.id)
                      setIsRunning(true)
                      setSelectedTask({ ...selectedTask, status: 'in-progress' })
                      refetch()
                    } catch (e) {}
                  }}
                >
                  <div className="p-1.5 bg-blue-100 rounded-md">
                    {resumeMutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  </div>
                  Tiếp tục sản xuất
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  className="gap-2 h-12 px-6 border-amber-300 text-amber-700 hover:bg-amber-50 rounded-xl shadow-sm transition-all hover:scale-105"
                  onClick={() => setPauseDialogOpen(true)}
                  disabled={selectedTask?.status !== 'in-progress'}
                >
                  <div className="p-1.5 bg-amber-100 rounded-md">
                    <Pause className="h-4 w-4" />
                  </div>
                  Tạm dừng sản xuất
                </Button>
              )}
              <Button 
                variant="outline" 
                className="gap-2 h-12 px-6 border-red-300 text-red-700 hover:bg-red-50 rounded-xl shadow-sm transition-all hover:scale-105"
                onClick={() => setIncidentDialogOpen(true)}
              >
                <div className="p-1.5 bg-red-100 rounded-md">
                  <AlertCircle className="h-4 w-4" />
                </div>
                Gọi sự cố (Andon)
              </Button>
              <Button 
                variant="outline" 
                className="gap-2 h-12 px-6 border-green-300 text-green-700 hover:bg-green-50 rounded-xl shadow-sm transition-all hover:scale-105"
                onClick={() => setCompleteDialogOpen(true)}
              >
                <div className="p-1.5 bg-green-100 rounded-md">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                Hoàn thành nhiệm vụ
              </Button>
            </div>

            {/* Main Action Footer */}
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => { setIsRunning(false); setDetailDialogOpen(false) }} className="gap-2 h-11 px-6 rounded-xl">
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </Button>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2 h-11 px-8 rounded-xl shadow-md lg:shadow-orange-200 transition-all active:scale-95" onClick={handleSaveUpdate}>
                <Save className="h-4 w-4" />
                Lưu cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Incident Report Dialog */}
      <Dialog open={incidentDialogOpen} onOpenChange={setIncidentDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="bg-red-700 text-white px-6 py-4 -mx-6 -mt-6 rounded-t-lg">
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Gọi sự cố (Andon Report)
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-xs font-medium">
               Hệ thống sẽ ghi nhận downtime và thông báo khẩn tới bộ phận kỹ thuật.
            </div>
            <div className="space-y-2">
              <Label>Loại sự cố</Label>
              <Select value={incidentForm.type} onValueChange={(v) => setIncidentForm({...incidentForm, type: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="-- Chọn loại sự cố --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mechanical">Hỏng hóc cơ khí</SelectItem>
                  <SelectItem value="electrical">Lỗi điện / điều khiển</SelectItem>
                  <SelectItem value="material">Chất lượng nguyên liệu</SelectItem>
                  <SelectItem value="tooling">Lỗi dao cụ / khuôn</SelectItem>
                  <SelectItem value="other">Lý do khác</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Mô tả chi tiết</Label>
              <Input 
                placeholder="Nhập mô tả..." 
                value={incidentForm.description} 
                onChange={(e) => setIncidentForm({...incidentForm, description: e.target.value})}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIncidentDialogOpen(false)}>Hủy</Button>
            <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={handleReportIncident}>Xác nhận & Gửi báo cáo</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion Confirmation Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận kết thúc nhiệm vụ</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
             <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-slate-50 rounded-lg border">
                 <p className="text-[10px] text-slate-500 uppercase font-bold">SL Hoàn thành</p>
                 <p className="text-xl font-bold">{updateForm.completedQuantity}</p>
               </div>
               <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                 <p className="text-[10px] text-red-500 uppercase font-bold">Tổng NG</p>
                 <p className="text-xl font-bold text-red-600">{updateForm.ngQuantity}</p>
               </div>
             </div>
             <p className="text-sm text-slate-600">Bạn có chắc chắn muốn kết thúc nhiệm vụ <strong>{selectedTask?.jobId}</strong> và báo cáo công việc?</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>Kiểm tra lại</Button>
            <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={handleSaveUpdate}>Xác nhận & Báo công</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion Success Dialog */}
      <Dialog open={completionSuccessDialogOpen} onOpenChange={setCompletionSuccessDialogOpen}>
        <DialogContent className="sm:max-w-md text-center py-10">
           <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4 scale-110">
              <PartyPopper className="h-8 w-8" />
           </div>
           <h2 className="text-2xl font-bold text-slate-900 mb-2">Báo công thành công!</h2>
           <p className="text-slate-600 mb-8 px-6">Dữ liệu sản xuất đã được lưu vào hệ thống. Lệnh sản xuất đã được cập nhật trạng thái.</p>
           <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 text-white rounded-xl" onClick={() => {
             setCompletionSuccessDialogOpen(false);
             setDetailDialogOpen(false);
             refetch();
           }}>
             Quay về danh sách
           </Button>
        </DialogContent>
      </Dialog>

      {/* Pause/Downtime Dialog */}
      <Dialog open={pauseDialogOpen} onOpenChange={setPauseDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pause className="h-5 w-5 text-amber-500" />
              Tạm dừng nhiệm vụ
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Lý do dừng máy *</Label>
              <Select value={pauseReason} onValueChange={setPauseReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nguyên nhân" />
                </SelectTrigger>
                <SelectContent>
                  {(stoppageReasons as any[]).map(reason => (
                    <SelectItem key={reason.code || reason.id} value={reason.name || reason.reasonName}>
                      {reason.name || reason.reasonName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Ghi chú thêm</Label>
              <Input 
                placeholder="Nhập ghi chú (nếu có)..." 
                value={pauseNote} 
                onChange={(e) => setPauseNote(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPauseDialogOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-amber-600 hover:bg-amber-700 text-white"
              disabled={!pauseReason || pauseMutation.isPending}
              onClick={async () => {
                const taskId = selectedTask?._id || selectedTask?.id;
                if (taskId) {
                  try {
                    await pauseMutation.mutateAsync({
                      id: taskId,
                      reason: pauseReason,
                      note: pauseNote
                    })
                    setIsRunning(false)
                    setPauseDialogOpen(false)
                    setSelectedTask({ ...selectedTask, status: 'paused' })
                    refetch()
                  } catch (e) {}
                }
              }}
            >
              {pauseMutation.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Pause className="h-4 w-4 mr-2" />
              )}
              Xác nhận dừng
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
