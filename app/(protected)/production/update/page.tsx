"use client"

import { useEffect, useMemo, useState } from "react"
import { useAssignments } from "@/hooks/use-assignments"
import { useAssets } from "@/features/asset/hooks/useAssets"
import { useStoppageReasons } from "@/features/stoppage-reasons/hooks/useStoppageReasons"
import { filterStoppageReasonsForAsset } from "@/features/stoppage-reasons/utils/stoppage-reason-filters"
import { useNgReasons } from "@/features/ng-reasons/hooks/useNgReasons"
import { filterNgReasonsForProduct } from "@/features/ng-reasons/utils/ng-reason-filters"
import {
  useCompleteProductionLogMutation,
  usePauseProductionLogMutation,
  useProductionLogsQuery,
  useResumeProductionLogMutation,
  useStartProductionMutation,
  useUpdateProductionLogMutation,
} from "@/features/production/hooks/useProductionLogs"
import { productionLogsApi } from "@/features/production/api/production-logs.api"
import { TaskDetailModal } from "@/components/oee/task-detail-modal"
import { ProductionUpdateDialog } from "@/components/oee/production-update-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card } from "@/components/ui/card"
import { Badge as StatusBadge } from "@/components/ui/badge"
import type { ProductionAssignment } from "@/lib/types"
import { Search, RefreshCw, Eye } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

type Task = ProductionAssignment

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "bg-yellow-50", text: "text-yellow-700", label: "Chờ" },
  "in-progress": { bg: "bg-blue-50", text: "text-blue-700", label: "Đang chạy" },
  completed: { bg: "bg-green-50", text: "text-green-700", label: "Hoàn thành" },
  stopped: { bg: "bg-red-50", text: "text-red-700", label: "Dừng" },
}

const normalizeDisplayStatus = (
  taskStatus: ProductionAssignment["status"],
  logStatus?: "IN_PROGRESS" | "PAUSED" | "COMPLETED",
): "pending" | "in-progress" | "completed" | "stopped" => {
  if (logStatus === "PAUSED") return "stopped"
  if (logStatus === "COMPLETED") return "completed"
  if (logStatus === "IN_PROGRESS") return "in-progress"
  return taskStatus
}

export default function ProductionUpdatePage() {
  const [isHydrated, setIsHydrated] = useState(false)
  const { tasks } = useAssignments()
  const { data: equipment = [] } = useAssets()
  const { data: stoppageReasons = [] } = useStoppageReasons()
  const { data: ngReasons = [] } = useNgReasons()
  const { data: productionLogs = [] } = useProductionLogsQuery()
  const startMutation = useStartProductionMutation()
  const updateLogMutation = useUpdateProductionLogMutation()
  const completeLogMutation = useCompleteProductionLogMutation()
  const pauseLogMutation = usePauseProductionLogMutation()
  const resumeLogMutation = useResumeProductionLogMutation()

  // List view state
  const [filterTaskCode, setFilterTaskCode] = useState("")
  const [filterEquipment, setFilterEquipment] = useState("all")
  const [filterStatus, setFilterStatus] = useState("in-progress")
  // Detail modal state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [selectedLogId, setSelectedLogId] = useState<string>("")
  const [initialDialogData, setInitialDialogData] = useState<{
    cumulativeQuantity: number
    ngQuantity: number
    ngEntries: Array<{ id: string; time: string; quantity: number; reason: string }>
    stoppageEntries: Array<{ id: string; time: string; interval: string; reason: string }>
    logStatus: "IN_PROGRESS" | "PAUSED" | "COMPLETED"
    runTime: number
    idleTime: number
    stopTime: number
  } | null>(null)
  const [taskDetailModalOpen, setTaskDetailModalOpen] = useState(false)

  const stoppageReasonsForTask = useMemo(
    () => filterStoppageReasonsForAsset(stoppageReasons, selectedTask?.equipmentId),
    [stoppageReasons, selectedTask?.equipmentId],
  )

  const ngReasonsForTask = useMemo(
    () => filterNgReasonsForProduct(ngReasons, selectedTask?.productId),
    [ngReasons, selectedTask?.productId],
  )

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const latestLog = productionLogs.find((l) => l.jobId === task.jobId)
      const displayStatus = normalizeDisplayStatus(task.status, latestLog?.status)
      if (filterTaskCode && !task.jobId.toLowerCase().includes(filterTaskCode.toLowerCase())) return false
      if (filterEquipment !== "all" && task.equipmentId !== filterEquipment) return false
      if (filterStatus !== "all" && displayStatus !== filterStatus) return false
      return true
    })
  }, [tasks, productionLogs, filterTaskCode, filterEquipment, filterStatus])

  const getOrCreateActiveLog = async (task: Task) => {
    const existing = productionLogs.find(
      (l) =>
        l.assignmentId === task.id &&
        (l.status === "IN_PROGRESS" || l.status === "PAUSED"),
    )
    if (existing) return existing.id
    const created = await startMutation.mutateAsync({ assignmentId: task.id })
    return created.id
  }

  const getLatestLogId = (task: Task) => {
    const logs = productionLogs
      .filter((l) => l.assignmentId === task.id)
      .sort(
        (a, b) =>
          new Date(b.actualStartTime || 0).getTime() -
          new Date(a.actualStartTime || 0).getTime(),
      )
    return logs[0]?.id || ""
  }

  const handleTaskClick = async (task: Task) => {
    try {
      const logId =
        task.status === "completed"
          ? getLatestLogId(task)
          : await getOrCreateActiveLog(task)
      const log = logId ? await productionLogsApi.getById(logId) : null
      setSelectedTask(task)
      setSelectedLogId(logId)
      setInitialDialogData(
        log
          ? {
              cumulativeQuantity: Number(log.cumulativeQuantity || log.goodQuantity || 0),
              ngQuantity: Number(log.ngQuantity || 0),
              ngEntries: (log.ngRecords || []).map((item, idx) => ({
                id: `ng-prefill-${idx}`,
                time: "-",
                quantity: Number(item.quantity || 0),
                reason: item.reason || "",
              })),
              stoppageEntries: (log.stopRecords || []).map((item, idx) => ({
                id: `stop-prefill-${idx}`,
                time: "-",
                interval:
                  item.notes && String(item.notes).trim() !== ""
                    ? String(item.notes)
                    : `${Number(item.durationSec || 0)} giây`,
                reason: item.reason || "",
              })),
              logStatus: log.status,
              runTime: Number(log.actualRunTimeSec || 0),
              idleTime: Number(log.totalIdleTimeSec || 0),
              stopTime: Number(log.totalStopTimeSec || 0),
            }
          : {
              cumulativeQuantity: 0,
              ngQuantity: 0,
              ngEntries: [],
              stoppageEntries: [],
              logStatus: "IN_PROGRESS",
              runTime: 0,
              idleTime: 0,
              stopTime: 0,
            },
      )
      setDetailDialogOpen(true)
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Không thể mở form cập nhật sản xuất")
    }
  }

  const handleTaskCodeClick = (task: Task) => {
    setSelectedTask(task)
    setTaskDetailModalOpen(true)
  }

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 max-w-full min-w-0">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 leading-tight">Cập nhật tiến độ sản xuất</h1>
          <p className="text-sm text-slate-600">Quản lý và cập nhật tiến độ sản xuất cho các nhiệm vụ</p>
        </div>

        {/* Filter Bar */}
        <Card className="bg-card border p-3 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">MÃ NHIỆM VỤ</span>
              <Input
                placeholder="Nhập mã JOB..."
                value={filterTaskCode}
                onChange={(e) => setFilterTaskCode(e.target.value)}
                className="w-full sm:w-40 min-h-11 text-base sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">THIẾT BỊ</span>
              {isHydrated ? (
                <Select value={filterEquipment} onValueChange={setFilterEquipment}>
                  <SelectTrigger className="w-full sm:w-40 min-h-11">
                    <SelectValue placeholder="Tất cả" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    {equipment.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input className="w-full sm:w-40 min-h-11" value="Tất cả" readOnly />
              )}
            </div>

            <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">TRẠNG THÁI</span>
              {isHydrated ? (
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-40 min-h-11">
                    <SelectValue placeholder="Tất cả" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="pending">Chờ</SelectItem>
                    <SelectItem value="in-progress">Đang chạy</SelectItem>
                    <SelectItem value="completed">Hoàn thành</SelectItem>
                    <SelectItem value="stopped">Dừng</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Input className="w-full sm:w-40 min-h-11" value="Đang chạy" readOnly />
              )}
            </div>

            <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-0">
              <Button className="bg-primary min-h-11 flex-1 sm:flex-initial">
                <Search className="h-4 w-4 mr-2 shrink-0" />
                Lọc
              </Button>
              <Button 
                variant="outline" 
                className="min-h-11 min-w-11"
                onClick={() => {
                  setFilterTaskCode("")
                  setFilterEquipment("all")
                  setFilterStatus("in-progress")
                }}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>

            <span className="text-sm text-muted-foreground font-medium sm:ml-auto pt-1 sm:pt-0 w-full sm:w-auto text-center sm:text-left">
              {filteredTasks.length} / {tasks.length} nhiệm vụ
            </span>
          </div>
        </Card>

        {/* Tasks Table */}
        <Card className="bg-card border overflow-hidden min-w-0">
          <div className="overflow-x-auto -mx-px touch-pan-x">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 hover:bg-slate-50">
                  <TableHead className="font-semibold text-slate-700 w-12">STT</TableHead>
                  <TableHead className="font-semibold text-slate-700">Thời gian</TableHead>
                  <TableHead className="font-semibold text-slate-700">Mã Nhiệm Vụ</TableHead>
                  <TableHead className="font-semibold text-slate-700">Thiết Bị</TableHead>
                  <TableHead className="font-semibold text-slate-700">Mã SP</TableHead>
                  <TableHead className="font-semibold text-slate-700">Công Đoạn</TableHead>
                  <TableHead className="font-semibold text-slate-700">Trạng Thái</TableHead>
                  <TableHead className="font-semibold text-slate-700 w-20">Hành Động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Không có nhiệm vụ nào
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task, idx) => {
                    const log = productionLogs.find(l => l.jobId === task.jobId)
                    const displayStatus = normalizeDisplayStatus(task.status, log?.status)
                    return (
                      <TableRow key={task.id} className="hover:bg-slate-50">
                        <TableCell className="text-sm text-slate-600">{idx + 1}</TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {log?.actualStartTime
                            ? new Date(log.actualStartTime).toLocaleString("vi-VN")
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() => handleTaskCodeClick(task)}
                            className="text-primary font-mono font-semibold hover:underline text-sm"
                          >
                            {task.jobId}
                          </button>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">{task.equipmentName}</TableCell>
                        <TableCell className="text-sm text-slate-600">{task.productCode}</TableCell>
                        <TableCell className="text-sm text-slate-600">{task.process}</TableCell>
                        <TableCell>
                          <StatusBadge
                            variant="outline"
                            className={cn(
                              "font-medium",
                              statusColors[displayStatus]?.bg,
                              statusColors[displayStatus]?.text,
                            )}
                          >
                            {statusColors[displayStatus]?.label || displayStatus}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-10 min-w-10 touch-manipulation"
                            onClick={() => void handleTaskClick(task)}
                            title={
                              task.status === "completed"
                                ? "Xem chi tiết (đã hoàn thành)"
                                : "Cập nhật sản xuất"
                            }
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

      <ProductionUpdateDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        selectedTask={selectedTask}
        ngReasons={ngReasonsForTask}
        stoppageReasons={stoppageReasonsForTask}
        readOnly={selectedTask?.status === "completed"}
        initialData={initialDialogData || undefined}
        onPause={async () => {
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để tạm dừng")
            return
          }
          await pauseLogMutation.mutateAsync(selectedLogId)
        }}
        onResume={async () => {
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để tiếp tục")
            return
          }
          await resumeLogMutation.mutateAsync(selectedLogId)
        }}
        onSave={async (payload) => {
          if (selectedTask?.status === "completed") {
            toast.error("Nhiệm vụ đã hoàn thành, không thể cập nhật")
            return
          }
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để lưu")
            return
          }
          await updateLogMutation.mutateAsync({
            id: selectedLogId,
            dto: {
              goodQuantity: Math.max(0, payload.cumulativeQuantity - payload.ngQuantity),
              ngQuantity: payload.ngQuantity,
              ngRecords: payload.ngEntries.map((item) => ({
                reason: item.reason,
                quantity: item.quantity,
                notes: "",
              })),
              stopRecords: payload.stoppageEntries.map((item) => ({
                reason: item.reason,
                category: "STOP",
                durationSec: 0,
                notes: item.interval,
              })),
            },
          })
          toast.success("Đã lưu cập nhật sản xuất")
        }}
        onComplete={async (payload) => {
          if (selectedTask?.status === "completed") {
            toast.error("Nhiệm vụ đã hoàn thành")
            return
          }
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để hoàn thành")
            return
          }
          await completeLogMutation.mutateAsync({
            id: selectedLogId,
            dto: {
              goodQuantity: Math.max(0, payload.cumulativeQuantity - payload.ngQuantity),
              ngQuantity: payload.ngQuantity,
              ngRecords: payload.ngEntries.map((item) => ({
                reason: item.reason,
                quantity: item.quantity,
                notes: "",
              })),
              stopRecords: payload.stoppageEntries.map((item) => ({
                reason: item.reason,
                category: "STOP",
                durationSec: 0,
                notes: item.interval,
              })),
            },
          })
          toast.success("Đã hoàn thành cập nhật sản xuất")
          setDetailDialogOpen(false)
        }}
      />

      {/* Task Detail Modal for Production Start Interface */}
      {selectedTask && (
        <TaskDetailModal
          open={taskDetailModalOpen}
          onOpenChange={setTaskDetailModalOpen}
          task={selectedTask}
          onStartProduction={() => {
            setTaskDetailModalOpen(false)
          }}
        />
      )}
    </div>
  )
}
