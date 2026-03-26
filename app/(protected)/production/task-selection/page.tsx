"use client"

import { useState } from "react"
import { useProductionStore } from "@/features/production/store/production.store"
import { useEquipmentCatalog } from "@/features/products/hooks/useProductsCatalog"
import { useRouter } from "next/navigation"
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
import { TaskDetailDialog } from "@/components/oee/task-detail-dialog"
import { cn } from "@/lib/utils"
import { Search, RefreshCw, List, Grid3X3, ArrowDown, Play, Eye, Check, Plus } from "lucide-react"

export default function TaskSelectionPage() {
  const router = useRouter()
  const productionTasks = useProductionStore((s) => s.assignmentTasks)
  const { data: equipment = [] } = useEquipmentCatalog()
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

  const filteredTasks = productionTasks.filter((task) => {
    if (filters.equipmentId !== "all" && task.equipmentId !== filters.equipmentId) return false
    if (filters.jobId && !task.jobId.toLowerCase().includes(filters.jobId.toLowerCase())) return false
    if (filters.status !== "all" && task.status !== filters.status) return false
    if (filters.priority !== "all" && task.priority !== filters.priority) return false
    return true
  })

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
    <>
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
                {equipment.map((eq) => (
                  <SelectItem key={eq.id} value={eq.id}>
                    {eq.name}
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

          <Button variant="outline">
            <RefreshCw className="h-4 w-4" />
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

          {viewMode === "list" ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>STT</TableHead>
                  <TableHead>MÃ NHIỆM VỤ</TableHead>
                  <TableHead>MÃ THIẾT BỊ</TableHead>
                  <TableHead>MÃ SẢN PHẨM</TableHead>
                  <TableHead>CÔNG ĐOẠN</TableHead>
                  <TableHead>SẢN LƯỢNG</TableHead>
                  <TableHead>NGÀY BẮT ĐẦU</TableHead>
                  <TableHead>NGÀY KẾT THÚC</TableHead>
                  <TableHead>ƯU TIÊN</TableHead>
                  <TableHead>TIẾN ĐỘ</TableHead>
                  <TableHead>THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>{task.stt}</TableCell>
                    <TableCell>
                      <span className="text-primary font-medium">{task.jobId}</span>
                    </TableCell>
                    <TableCell>{task.equipmentName}</TableCell>
                    <TableCell>{task.productCode}</TableCell>
                    <TableCell>{task.process}</TableCell>
                    <TableCell className="font-medium">{task.quantity.toLocaleString()}</TableCell>
                    <TableCell>{task.startDate}</TableCell>
                    <TableCell>{task.endDate}</TableCell>
                    <TableCell>{getPriorityBadge(task.priority)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 min-w-24">
                        <Progress value={task.progress} className="h-2 flex-1" />
                        <span className={cn(
                          "text-xs font-medium",
                          task.progress === 100 ? "text-status-running" :
                          task.progress > 0 ? "text-status-idle" : "text-muted-foreground"
                        )}>
                          {task.progress}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getActionButton(task, task.status, task.progress)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-background border rounded-lg p-4 flex flex-col gap-3 hover:shadow-md transition-shadow"
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-primary font-semibold text-sm leading-tight">{task.jobId}</span>
                    {getPriorityBadge(task.priority)}
                  </div>

                  {/* Info rows */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Thiết bị</span>
                      <span className="font-medium text-right">{task.equipmentName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Mã SP</span>
                      <span className="font-medium">{task.productCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Công đoạn</span>
                      <span className="font-medium">{task.process}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sản lượng</span>
                      <span className="font-medium">{task.quantity.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bắt đầu</span>
                      <span className="font-medium">{task.startDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Kết thúc</span>
                      <span className="font-medium">{task.endDate}</span>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Tiến độ</span>
                      <span className={cn(
                        "font-semibold",
                        task.progress === 100 ? "text-emerald-600" :
                        task.progress > 0 ? "text-amber-600" : "text-muted-foreground"
                      )}>
                        {task.progress}%
                      </span>
                    </div>
                    <Progress value={task.progress} className="h-2" />
                  </div>

                  {/* Action */}
                  <div className="pt-1">
                    {getActionButton(task, task.status, task.progress)}
                  </div>
                </div>
              ))}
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
    </>
  )
}
