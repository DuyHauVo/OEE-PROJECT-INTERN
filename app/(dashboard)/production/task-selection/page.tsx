"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TaskDetailDialog } from "@/features/production/components/task-detail-dialog"
import { cn } from "@/lib/utils"
import { getProductionTasks, getDevices, ProductionTask, Device } from "@/lib/api/production-helpers.api"
import { Search, RefreshCw, List, Grid3X3, ArrowDown, Play, Eye, Check, Plus, Loader2 } from "lucide-react"
import { useEffect, useCallback } from "react"
import { toast } from "sonner"
import { format } from "date-fns"

export default function TaskSelectionPage() {
  const router = useRouter()
  const [tasks, setTasks] = useState<ProductionTask[]>([])
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    equipmentId: "all",
    jobId: "",
    status: "all",
    priority: "all",
  })
  const [viewMode, setViewMode] = useState<"list" | "grid">("list")
  const [detailDialog, setDetailDialog] = useState({
    open: false,
    task: null as any,
    mode: "confirm" as "confirm" | "view" | "success",
  })
  const [addPriorityDialog, setAddPriorityDialog] = useState(false)
  const [newPriorityMode, setNewPriorityMode] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [t, d] = await Promise.all([getProductionTasks(), getDevices()])
      setTasks(t)
      setDevices(d)
    } catch (e: any) {
      toast.error("Lỗi tải dữ liệu: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const filteredTasks = tasks.filter((task) => {
    if (filters.equipmentId !== "all" && task.key !== filters.equipmentId) return false
    if (filters.jobId && !task.jobId?.toLowerCase().includes(filters.jobId.toLowerCase())) return false
    
    // Status filter - need overallStatus logic
    const status = getOverallStatus(task)
    if (filters.status !== "all" && status.toLowerCase() !== filters.status.toLowerCase()) return false
    
    if (filters.priority !== "all" && task.priority !== filters.priority) return false
    return true
  })

  function getOverallStatus(task: ProductionTask) {
    if (task.shifts.every(s => s.status === "Hoàn thành" || s.status === "Completed")) return "completed"
    if (task.shifts.some(s => s.status === "Chạy" || s.status === "In-progress")) return "in-progress"
    return "pending"
  }

  const getProgress = (task: ProductionTask) => {
    if (!task.targetQuantity || task.targetQuantity === 0) return 0
    return Math.min(100, Math.round(((task.actualQuantity || 0) / task.targetQuantity) * 100))
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge className="bg-status-stopped/15 text-status-stopped border-status-stopped/30">Cao</Badge>
      case "medium":
        return <Badge className="bg-status-idle/15 text-status-idle border-status-idle/30">Trung bình</Badge>
      case "low":
        return <Badge className="bg-primary/15 text-primary border-primary/30">Thấp</Badge>
      default:
        return null
    }
  }

  const handleStartTask = (task: any) => {
    setDetailDialog({
      open: true,
      task,
      mode: "confirm",
    })
  }

  const handleViewTask = (task: any) => {
    setDetailDialog({
      open: true,
      task,
      mode: "view",
    })
  }

  const handleStartProduction = (task: any) => {
    setDetailDialog({
      open: true,
      task,
      mode: "success",
    })
  }

  const getActionButton = (task: any, status: string, progress: number) => {
    if (status === "completed" || progress === 100) {
      return (
        <Button variant="outline" size="sm" className="text-status-running border-status-running/30">
          <Check className="h-4 w-4 mr-1" />
          Hoàn thành
        </Button>
      )
    }
    if (status === "in-progress") {
      return (
        <Button 
          variant="outline" 
          size="sm" 
          className="text-primary border-primary/30"
          onClick={() => handleViewTask(task)}
        >
          <Eye className="h-4 w-4 mr-1" />
          Xem
        </Button>
      )
    }
    return (
      <Button 
        size="sm" 
        className="bg-primary"
        onClick={() => handleStartTask(task)}
      >
        <Play className="h-4 w-4 mr-1" />
        Bắt đầu
      </Button>
    )
  }

  const handleAddPriorityMode = () => {
    if (newPriorityMode.trim()) {
      setAddPriorityDialog(false)
      setNewPriorityMode("")
      // Navigate to production update page after saving
      router.push("/production/update")
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Filters */}
        <div className="flex items-center gap-4 bg-card p-4 rounded-lg border">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">MÃ THIẾT BỊ</span>
            <Select
              value={filters.equipmentId}
              onValueChange={(v) => setFilters({ ...filters, equipmentId: v })}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                {devices.map((d) => (
                  <SelectItem key={d.key} value={d.key}>
                    {d.deviceName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">MÃ NHIỆM VỤ</span>
            <Input
              placeholder="Nhập mã JOB..."
              value={filters.jobId}
              onChange={(e) => setFilters({ ...filters, jobId: e.target.value })}
              className="w-36"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">TRẠNG THÁI</span>
            <Select
              value={filters.status}
              onValueChange={(v) => setFilters({ ...filters, status: v })}
            >
              <SelectTrigger className="w-32">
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

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">MỨC ƯU TIÊN</span>
            <Select
              value={filters.priority}
              onValueChange={(v) => {
                if (v === "add-new") {
                  setAddPriorityDialog(true)
                } else {
                  setFilters({ ...filters, priority: v })
                }
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="high">Cao</SelectItem>
                <SelectItem value="medium">Trung bình</SelectItem>
                <SelectItem value="low">Thấp</SelectItem>
                <SelectItem value="add-new">
                  <div className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Thêm mới
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button className="bg-primary">
            <Search className="h-4 w-4 mr-2" />
            Lọc
          </Button>

          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>

        {/* Task List */}
        <div className="bg-card rounded-lg border">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">Danh sách nhiệm vụ ({filteredTasks.length})</h2>
            <div className="flex items-center gap-1">
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("list")}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("grid")}
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon">
                <ArrowDown className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
               <Loader2 className="h-8 w-8 animate-spin text-primary" />
               <span className="text-muted-foreground">Đang tải danh sách nhiệm vụ...</span>
            </div>
          ) : viewMode === "list" ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>MÃ JOB</TableHead>
                  <TableHead>THIẾT BỊ</TableHead>
                  <TableHead>SẢN PHẨM</TableHead>
                  <TableHead>CÔNG ĐOẠN</TableHead>
                  <TableHead>SẢN LƯỢNG</TableHead>
                  <TableHead>NGÀY</TableHead>
                  <TableHead>ƯU TIÊN</TableHead>
                  <TableHead>TIẾN ĐỘ</TableHead>
                  <TableHead className="text-right">THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                     <TableCell colSpan={9} className="text-center py-12 text-muted-foreground italic">
                        Không tìm thấy nhiệm vụ nào phù hợp.
                     </TableCell>
                  </TableRow>
                ) : filteredTasks.map((task, index) => {
                  const status = getOverallStatus(task)
                  const progress = getProgress(task)
                  return (
                  <TableRow key={task._id || `task-${index}`}>
                    <TableCell>
                      <span className="text-primary font-bold uppercase">{task.jobId}</span>
                    </TableCell>
                    <TableCell>
                       <div className="font-medium">{task.deviceName}</div>
                       <div className="text-xs text-muted-foreground">{task.key}</div>
                    </TableCell>
                    <TableCell>
                       <div className="font-medium">{task.productName}</div>
                       <div className="text-xs text-muted-foreground">{task.productId}</div>
                    </TableCell>
                    <TableCell>{task.process || "—"}</TableCell>
                    <TableCell className="font-medium">
                      {task.actualQuantity?.toLocaleString()} / {task.targetQuantity?.toLocaleString()}
                    </TableCell>
                    <TableCell>{format(new Date(task.date), "dd/MM/yyyy")}</TableCell>
                    <TableCell>{getPriorityBadge(task.priority || "medium")}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 min-w-24">
                        <Progress value={progress} className="h-2 flex-1" />
                        <span className={cn(
                          "text-xs font-medium",
                          progress === 100 ? "text-status-running" :
                          progress > 0 ? "text-status-idle" : "text-muted-foreground"
                        )}>
                          {progress}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {getActionButton(task, status, progress)}
                    </TableCell>
                  </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
              {filteredTasks.map((task, index) => {
                const status = getOverallStatus(task)
                const progress = getProgress(task)
                return (
                <div
                  key={task._id || `task-${index}`}
                  className="bg-background border rounded-lg p-4 flex flex-col gap-3 hover:shadow-md transition-shadow"
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-primary font-bold text-sm leading-tight uppercase">{task.jobId}</span>
                    {getPriorityBadge(task.priority || "medium")}
                  </div>

                  {/* Info rows */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Thiết bị</span>
                      <span className="font-medium text-right">{task.deviceName}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Sản phẩm</span>
                      <span className="font-medium text-right truncate">{task.productName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Công đoạn</span>
                      <span className="font-medium">{task.process || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sản lượng</span>
                      <span className="font-medium">{task.actualQuantity?.toLocaleString()} / {task.targetQuantity?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ngày</span>
                      <span className="font-medium">{format(new Date(task.date), "dd/MM/yyyy")}</span>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Tiến độ</span>
                      <span className={cn(
                        "font-semibold",
                        progress === 100 ? "text-emerald-600" :
                        progress > 0 ? "text-amber-600" : "text-muted-foreground"
                      )}>
                        {progress}%
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>

                  {/* Action */}
                  <div className="pt-1 flex justify-end">
                    {getActionButton(task, status, progress)}
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Task Detail Dialog */}
      <TaskDetailDialog
        open={detailDialog.open}
        onOpenChange={(open) => setDetailDialog({ ...detailDialog, open })}
        task={detailDialog.task}
        mode={detailDialog.mode}
        onStart={handleStartProduction}
      />

      {/* Add Priority Mode Dialog */}
      <Dialog open={addPriorityDialog} onOpenChange={setAddPriorityDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm chế độ ưu tiên mới</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">
                TÊN CHẾ ĐỘ
              </label>
              <Input
                placeholder="Nhập tên chế độ ưu tiên..."
                value={newPriorityMode}
                onChange={(e) => setNewPriorityMode(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setAddPriorityDialog(false)
                  setNewPriorityMode("")
                }}
                className="flex-1"
              >
                Hủy
              </Button>
              <Button
                onClick={handleAddPriorityMode}
                className="flex-1 bg-primary"
              >
                Lưu cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
