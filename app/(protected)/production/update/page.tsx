"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAssignments } from "@/hooks/use-assignments"
import { useEquipmentCatalog } from "@/features/products/hooks/useProductsCatalog"
import { useStoppageReasons } from "@/features/stoppage-reasons/hooks/useStoppageReasons"
import { useNgReasons } from "@/features/ng-reasons/hooks/useNgReasons"
import { useWorkShifts } from "@/features/work-shifts/hooks/useWorkShifts"
import { useProductionStore } from "@/features/production/store/production.store"
import { TaskDetailModal } from "@/components/oee/task-detail-modal"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge as StatusBadge } from "@/components/ui/badge"
import type { ProductionProgressUpdate } from "@/lib/types"
import { Plus, Search, RefreshCw, Eye, X, Save, ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

type Task = any

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "bg-yellow-50", text: "text-yellow-700", label: "Chờ" },
  "in-progress": { bg: "bg-blue-50", text: "text-blue-700", label: "Đang chạy" },
  completed: { bg: "bg-green-50", text: "text-green-700", label: "Hoàn thành" },
  stopped: { bg: "bg-red-50", text: "text-red-700", label: "Dừng" },
}

export default function ProductionUpdatePage() {
  const router = useRouter()
  const { tasks } = useAssignments()
  const productionStore = useProductionStore()
  const { data: equipment = [] } = useEquipmentCatalog()
  const { data: stoppageReasons = [] } = useStoppageReasons()
  const { data: ngReasons = [] } = useNgReasons()
  const { data: workShifts = [] } = useWorkShifts()

  // Hydration state
  const [isHydrated, setIsHydrated] = useState(false)

  // List view state
  const [filterTaskCode, setFilterTaskCode] = useState("")
  const [filterEquipment, setFilterEquipment] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filteredTasks, setFilteredTasks] = useState<Task[]>(tasks)

  // Detail modal state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [progressLogs, setProgressLogs] = useState<ProductionProgressUpdate[]>([])
  const [taskDetailModalOpen, setTaskDetailModalOpen] = useState(false)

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

  // Hydration effect
  useEffect(() => {
    setIsHydrated(true)
    // Initialize progress logs from store after hydration
    const logs = productionStore.getProgressLogs()
    if (logs && Array.isArray(logs)) {
      setProgressLogs(logs)
    }
  }, [])

  // Filter tasks
  useEffect(() => {
    let filtered = tasks
    
    if (filterTaskCode) {
      filtered = filtered.filter(t => 
        t.jobId.toLowerCase().includes(filterTaskCode.toLowerCase())
      )
    }
    
    if (filterEquipment !== "all") {
      filtered = filtered.filter(t => t.equipmentId === filterEquipment)
    }
    
    if (filterStatus !== "all") {
      filtered = filtered.filter(t => t.status === filterStatus)
    }
    
    setFilteredTasks(filtered)
  }, [tasks, filterTaskCode, filterEquipment, filterStatus])

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task)
    setUpdateForm({
      completedQuantity: "",
      ngQuantity: "",
      shift: "",
      stopReasonCode: "",
      stopReasonName: "",
      stopDuration: "",
      notes: "",
    })
    setDetailDialogOpen(true)
  }

  const handleTaskCodeClick = (task: Task) => {
    setSelectedTask(task)
    setTaskDetailModalOpen(true)
  }

  const handleSaveUpdate = () => {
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

    // Add to production store
    productionStore.addProgressLog(newUpdate)
    // Add to local state for UI update
    setProgressLogs(prev => [newUpdate, ...prev])
    setDetailDialogOpen(false)
  }

  return (
    <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-slate-900">Cập nhật tiến độ sản xuất</h1>
          <p className="text-sm text-slate-600">Quản lý và cập nhật tiến độ sản xuất cho các nhiệm vụ</p>
        </div>

        {/* Filter Bar */}
        <Card className="bg-card border p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">MÃ NHIỆM VỤ</span>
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
                  {equipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name}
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
                  <SelectItem value="pending">Chờ</SelectItem>
                  <SelectItem value="in-progress">Đang chạy</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                  <SelectItem value="stopped">Dừng</SelectItem>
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
        </Card>

        {/* Tasks Table */}
        <Card className="bg-card border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 hover:bg-slate-50">
                  <TableHead className="font-semibold text-slate-700 w-12">STT</TableHead>
                  <TableHead className="font-semibold text-slate-700">Thời gian</TableHead>
                  <TableHead className="font-semibold text-slate-700">Mã Nhiệm Vụ</TableHead>
                  <TableHead className="font-semibold text-slate-700">Thiết Bị</TableHead>
                  <TableHead className="font-semibold text-slate-700">Mã SP</TableHead>
                  <TableHead className="font-semibold text-slate-700">Công Đoạn</TableHead>
                  <TableHead className="font-semibold text-slate-700 w-20">Hành Động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Không có nhiệm vụ nào
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task, idx) => {
                    const log = progressLogs.find(l => l.jobId === task.jobId)
                    return (
                      <TableRow key={task.id} className="hover:bg-slate-50">
                        <TableCell className="text-sm text-slate-600">{idx + 1}</TableCell>
                        <TableCell className="text-sm text-slate-600">{log?.timestamp || "-"}</TableCell>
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
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTaskClick(task)}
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

      {/* Detail Update Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4 cursor-pointer" onClick={() => setDetailDialogOpen(false)} />
              Cập Nhật Sản Xuất
            </DialogTitle>
            <DialogDescription>
              {selectedTask && (
                <Badge className="bg-blue-600 text-white font-mono mt-2">
                  {selectedTask.jobId}
                </Badge>
              )}
            </DialogDescription>
          </DialogHeader>

          {selectedTask && (
            <div className="space-y-6 py-4">
              {/* Task Info Cards */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-slate-50">
                  <p className="text-xs text-slate-600 mb-1">Thiết Bị</p>
                  <p className="text-base font-semibold text-slate-900">{selectedTask.equipmentName}</p>
                </Card>
                <Card className="p-4 bg-blue-50">
                  <p className="text-xs text-slate-600 mb-1">Mã Nhiệm Vụ</p>
                  <p className="text-base font-semibold text-blue-900">{selectedTask.jobId}</p>
                </Card>
                <Card className="p-4 bg-slate-50">
                  <p className="text-xs text-slate-600 mb-1">Mã Sản Phẩm</p>
                  <p className="text-base font-semibold text-slate-900">{selectedTask.productCode}</p>
                </Card>
                <Card className="p-4 bg-slate-50">
                  <p className="text-xs text-slate-600 mb-1">Sản Lượng Mục Tiêu</p>
                  <p className="text-base font-semibold text-slate-900">{selectedTask.targetQuantity}</p>
                </Card>
              </div>

              {/* Update Form */}
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-slate-900">Thông Tin Cập Nhật</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="shift">Ca Sản Xuất</Label>
                    <Select value={updateForm.shift} onValueChange={(v) => setUpdateForm({...updateForm, shift: v})}>
                      <SelectTrigger id="shift">
                        <SelectValue placeholder="Chọn ca" />
                      </SelectTrigger>
                      <SelectContent>
                        {workShifts.map(shift => (
                          <SelectItem key={shift.id} value={shift.name}>
                            {shift.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="completedQty">Sản Lượng Hoàn Thành</Label>
                    <Input
                      id="completedQty"
                      type="number"
                      value={updateForm.completedQuantity}
                      onChange={(e) => setUpdateForm({...updateForm, completedQuantity: e.target.value})}
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="ngQty">Sản Lượng NG</Label>
                    <Input
                      id="ngQty"
                      type="number"
                      value={updateForm.ngQuantity}
                      onChange={(e) => setUpdateForm({...updateForm, ngQuantity: e.target.value})}
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="stopDuration">Thời Gian Dừng (phút)</Label>
                    <Input
                      id="stopDuration"
                      type="number"
                      value={updateForm.stopDuration}
                      onChange={(e) => setUpdateForm({...updateForm, stopDuration: e.target.value})}
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-2">
                    <Label htmlFor="stopReason">Nguyên Nhân Dừng</Label>
                    <Select 
                      value={updateForm.stopReasonCode} 
                      onValueChange={(v) => {
                        const reason = stoppageReasons.find(r => r.code === v)
                        setUpdateForm({
                          ...updateForm, 
                          stopReasonCode: v,
                          stopReasonName: reason?.name || ""
                        })
                      }}
                    >
                      <SelectTrigger id="stopReason">
                        <SelectValue placeholder="Chọn nguyên nhân" />
                      </SelectTrigger>
                      <SelectContent>
                        {stoppageReasons.map(reason => (
                          <SelectItem key={reason.code} value={reason.code}>
                            {reason.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="col-span-2">
                    <Label htmlFor="notes">Ghi Chú</Label>
                    <Textarea
                      id="notes"
                      value={updateForm.notes}
                      onChange={(e) => setUpdateForm({...updateForm, notes: e.target.value})}
                      placeholder="Ghi chú thêm..."
                      className="min-h-20"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end border-t pt-4">
                <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
                  Hủy
                </Button>
                <Button className="bg-orange-600 hover:bg-orange-700" onClick={handleSaveUpdate}>
                  <Save className="h-4 w-4 mr-2" />
                  Lưu Cập Nhật
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
