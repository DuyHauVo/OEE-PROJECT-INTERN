"use client"

import { useState, useEffect, useCallback } from "react"
import { AppLayout } from "@/components/layout/app-layout"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Pencil, Trash2, Plus, Loader2, RefreshCw, ClipboardList, Search, X, Copy } from "lucide-react"
import { format } from "date-fns"
import { Device, ProductionTask, Product } from "@/lib/types"
import { useDevices } from "@/features/device/hooks/useDevices"
import { useProductionTasks, useCreateTask, useUpdateTask, useDeleteTask } from "@/features/production/hooks/useProductionTasks"
import { useProducts } from "@/features/master-data/hooks/useMasterData"
import { toast } from "sonner"

// ---- Status helpers ----
function getTaskStatus(task: ProductionTask): "pending" | "in-progress" | "completed" | "paused" {
  if ((task as any).status) return (task as any).status as any

  const allShifts = task?.shifts || []
  if (allShifts.length === 0) return "pending"
  const statuses = allShifts.map(s => {
    const st = (s?.status || "").toLowerCase()
    if (st.includes("hoàn") || st === "completed") return "completed"
    if (st.includes("chạy") || st.includes("đang") || st === "running") return "in-progress"
    return "pending"
  })
  if (statuses.every(s => s === "completed")) return "completed"
  if (statuses.some(s => s === "in-progress" || s === "completed")) return "in-progress"
  return "pending"
}

const STATUS_CONFIG = {
  pending: { label: "Chờ thực hiện", class: "bg-amber-50 text-amber-700 border-amber-200" },
  "in-progress": { label: "Đang thực hiện", class: "bg-blue-50 text-blue-700 border-blue-200" },
  paused: { label: "Tạm dừng", class: "bg-orange-50 text-orange-700 border-orange-200" },
  completed: { label: "Hoàn thành", class: "bg-green-50 text-green-700 border-green-200" },
}

type FormData = {
  jobId: string
  key: string
  productId: string
  productName: string
  process: string
  targetQuantity: number
  startDate: string
  endDate: string
  status: string
  standardTime: string
  notes: string
}

const emptyForm = (): FormData => ({
  jobId: "",
  key: "",
  productId: "",
  productName: "",
  process: "",
  targetQuantity: 0,
  startDate: format(new Date(), "yyyy-MM-dd"),
  endDate: format(new Date(), "yyyy-MM-dd"),
  status: "Pending",
  standardTime: "",
  notes: "",
})

// ---- Status-to-shiftStatus mapper ----
function formStatusToShift(status: string) {
  if (status === "Hoàn thành") return "Hoàn thành"
  if (status === "Đang thực hiện") return "Đang chạy"
  return "Pending"
}

// ---- Page ----
export default function ProductionAssignmentPage() {
  // React Query Hooks
  const { data: devices = [] } = useDevices()
  const { data: tasks = [], isLoading: loading, refetch } = useProductionTasks()
  console.log("DEBUG: Production Tasks Data from API:", tasks);
  const { data: products = [] } = useProducts()

  const createMutation = useCreateTask()
  const updateMutation = useUpdateTask()
  const deleteMutation = useDeleteTask()

  const submitting = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending

  // Search / filter
  const [searchJob, setSearchJob] = useState("")
  const [filterDeviceId, setFilterDeviceId] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterStartDate, setFilterStartDate] = useState("")
  const [filterEndDate, setFilterEndDate] = useState("")


  // Add dialog
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState<FormData>(emptyForm())

  // Edit dialog
  const [editTask, setEditTask] = useState<ProductionTask | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<FormData>(emptyForm())

  // Duplicate dialog state (Advanced Port)
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false)
  const [duplicateSource, setDuplicateSource] = useState<ProductionTask | null>(null)
  const [duplicateMode, setDuplicateMode] = useState<"multi-machine" | "multi-day" | null>(null)
  const [selectedMachines, setSelectedMachines] = useState<string[]>([])
  const [outputPerMachine, setOutputPerMachine] = useState("")
  const [duplicateDateRange, setDuplicateDateRange] = useState({ from: format(new Date(), "yyyy-MM-dd"), to: format(new Date(), "yyyy-MM-dd") })
  const [duplicateCycle, setDuplicateCycle] = useState("daily")
  const [outputPerDay, setOutputPerDay] = useState("")

  // Delete confirm
  const [deleteId, setDeleteId] = useState<string | null>(null)


  // ---- Auto-generate Job ID ----
  const generateJobId = useCallback((existingTasks: ProductionTask[]) => {
    const today = new Date()
    const yymmdd = format(today, "yyMMdd")
    const prefix = `JOB${yymmdd}`
    const nums = existingTasks
      .filter(t => t.jobId?.startsWith(prefix))
      .map(t => {
        const suffix = (t.jobId || "").slice(-3)
        return parseInt(suffix)
      })
      .filter(n => !isNaN(n))
    const max = nums.length > 0 ? Math.max(...nums) : 0
    return `${prefix}${String(max + 1).padStart(3, "0")}`
  }, [])

  // ---- Auto-fill on load ----
  useEffect(() => {
    if (tasks.length > 0 && !form.jobId) {
      setForm(f => ({ ...f, jobId: generateJobId(tasks) }))
    }
  }, [tasks, generateJobId]) // Removed form.jobId to prevent loop, but check empty inside


  // ---- Open Add ----
  const handleOpenAdd = () => {
    setForm({ ...emptyForm(), jobId: generateJobId(tasks) })
    setAddOpen(true)
  }

  // ---- Submit Add ----
  const handleSubmit = async () => {
    if (!form.key) { toast.error("Vui lòng chọn thiết bị!"); return }
    if (!form.jobId) { toast.error("Vui lòng nhập mã nhiệm vụ!"); return }

    const device = devices.find(d => d.key === form.key)
    if (!device) { toast.error("Thiết bị không hợp lệ!"); return }

    try {
      await createMutation.mutateAsync({
        date: form.startDate,
        startDate: form.startDate,
        endDate: form.endDate,
        key: device.key,
        deviceName: device.deviceName,
        jobId: form.jobId,
        productId: form.productId,
        productName: form.productName,
        targetQuantity: Number(form.targetQuantity || 0),
        standardTime: Number(form.standardTime || 0),
        notes: form.notes,
        priority: "medium",
        process: form.process,
        status: form.status === "Hoàn thành" ? "completed" : form.status === "Đang thực hiện" ? "in-progress" : "pending",
        shifts: [{
          shiftName: "Default",
          status: formStatusToShift(form.status),
          employeeName: [],
        }],
      })
      toast.success("Phân công thành công!")
      setForm(f => ({ ...emptyForm(), jobId: generateJobId([...tasks, { jobId: f.jobId } as any]) }))
    } catch (err: any) {
      // Handled in hooks
    }
  }

  // ---- Open Edit ----
  const handleOpenEdit = (task: ProductionTask) => {
    setEditTask(task)
    const st = getTaskStatus(task)
    const statusLbl = st === "completed" ? "Hoàn thành" : st === "in-progress" ? "Đang thực hiện" : st === "paused" ? "Tạm dừng" : "Chờ thực hiện"
    setEditForm({
      jobId: task.jobId || "",
      key: task.key,
      productId: task.productId || "",
      productName: task.productName || "",
      process: task.process || "",
      targetQuantity: task.targetQuantity || 0,
      startDate: (task as any).startDate || format(new Date(task.date), "yyyy-MM-dd"),
      endDate: (task as any).endDate || format(new Date(task.date), "yyyy-MM-dd"),
      status: statusLbl,
      standardTime: (task.standardTime || "").toString(),
      notes: task.notes || "",
    })
    setEditOpen(true)
  }

  // ---- Submit Edit ----
  const handleUpdate = async () => {
    if (!editTask) return
    const device = devices.find(d => d.key === editForm.key)
    if (!device) { toast.error("Thiết bị không hợp lệ!"); return }
    try {
      await updateMutation.mutateAsync({
        id: editTask._id!,
        dto: {
          date: editForm.startDate,
          startDate: editForm.startDate,
          endDate: editForm.endDate,
          key: device.key,
          deviceName: device.deviceName,
          jobId: editForm.jobId,
          productId: editForm.productId,
          productName: editForm.productName,
          targetQuantity: Number(editForm.targetQuantity || 0),
          standardTime: Number(editForm.standardTime || 0),
          notes: editForm.notes,
          priority: "medium",
          process: editForm.process,
          status: editForm.status === "Hoàn thành" ? "completed" : editForm.status === "Đang thực hiện" ? "in-progress" : "pending",
          shifts: [{
            shiftName: "Default",
            status: formStatusToShift(editForm.status),
            employeeName: [],
          }],
        }
      })
      toast.success("Cập nhật phân công thành công!")
      setEditOpen(false)
    } catch (err: any) {
      // Handled in hooks
    }
  }

  // ---- Duplicate ----
  const handleOpenDuplicate = (task: ProductionTask) => {
    console.log("DEBUG: handleOpenDuplicate called with task:", task)
    setDuplicateSource(task)
    setDuplicateMode(null)
    setSelectedMachines([])
    setOutputPerMachine(String(task.targetQuantity || ""))
    setDuplicateDateRange({ 
      from: (task as any).startDate || format(new Date(), "yyyy-MM-dd"), 
      to: (task as any).endDate || format(new Date(), "yyyy-MM-dd") 
    })
    setDuplicateCycle("daily")
    setOutputPerDay(String(task.targetQuantity || ""))
    setDuplicateDialogOpen(true)
    toast.info("Đang mở popup sao chép...")
  }

  // ---- Open Duplicate from Top Form ----
  const handleOpenDuplicateFromForm = () => {
    if (!form.key) {
      toast.error("Vui lòng chọn thiết bị trong form trước!")
      return
    }
    const virtualTask: ProductionTask = {
      date: form.startDate || format(new Date(), "yyyy-MM-dd"),
      key: form.key,
      jobId: form.jobId || "New Task",
      productId: form.productId,
      productName: form.productName,
      process: form.process,
      targetQuantity: form.targetQuantity,
      standardTime: Number(form.standardTime || 0),
      notes: form.notes,
      deviceName: "",
      shifts: [],
    }

    handleOpenDuplicate(virtualTask)
  }


  const handleConfirmDuplicate = async () => {
    if (!duplicateSource || !duplicateMode) return

    const newAssignments: any[] = []
    let currentTasksForId = [...tasks]

    try {
      if (duplicateMode === "multi-machine") {
        if (selectedMachines.length === 0) {
          toast.error("Vui lòng chọn ít nhất 1 máy")
          return
        }

        for (const machineKey of selectedMachines) {
          const device = devices.find(d => d.key === machineKey)
          const nextJobId = generateJobId(currentTasksForId)
          
          const payload = {
            date: duplicateSource.date,
            startDate: (duplicateSource as any).startDate || duplicateSource.date,
            endDate: (duplicateSource as any).endDate || duplicateSource.date,
            key: machineKey,
            deviceName: device?.deviceName || "N/A",
            jobId: nextJobId,
            productId: duplicateSource.productId,
            productName: duplicateSource.productName,
            targetQuantity: Number(outputPerMachine || duplicateSource.targetQuantity || 0),
            standardTime: Number(duplicateSource.standardTime || 0),
            notes: duplicateSource.notes,
            priority: duplicateSource.priority || "medium",
            process: duplicateSource.process,
            status: "pending",
            shifts: [{
              shiftName: "Default",
              status: "Pending",
              employeeName: [],
            }],
          }

          const created = await createMutation.mutateAsync(payload)
          currentTasksForId.push(created)
        }
      } else if (duplicateMode === "multi-day") {
        const start = new Date(duplicateDateRange.from)
        const end = new Date(duplicateDateRange.to)
        if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
          toast.error("Khoảng thời gian không hợp lệ")
          return
        }

        let curr = new Date(start)
        const device = devices.find(d => d.key === duplicateSource.key)

        while (curr <= end) {
          const dateStr = format(curr, "yyyy-MM-dd")
          const nextJobId = generateJobId(currentTasksForId)

          const payload = {
            date: dateStr,
            startDate: dateStr,
            endDate: dateStr,
            key: duplicateSource.key,
            deviceName: device?.deviceName || "N/A",
            jobId: nextJobId,
            productId: duplicateSource.productId,
            productName: duplicateSource.productName,
            targetQuantity: Number(outputPerDay || duplicateSource.targetQuantity || 0),
            standardTime: Number(duplicateSource.standardTime || 0),
            notes: duplicateSource.notes,
            priority: duplicateSource.priority || "medium",
            process: duplicateSource.process,
            status: "pending",
            shifts: [{
              shiftName: "Default",
              status: "Pending",
              employeeName: [],
            }],
          }

          const created = await createMutation.mutateAsync(payload)
          currentTasksForId.push(created)

          // Advance
          if (duplicateCycle === "daily") curr.setDate(curr.getDate() + 1)
          else if (duplicateCycle === "weekly") curr.setDate(curr.getDate() + 7)
          else if (duplicateCycle === "monthly") curr.setMonth(curr.getMonth() + 1)
        }
      }

      toast.success(`Đã sao chép thành công!`)
      setDuplicateDialogOpen(false)
      refetch()
    } catch (err: any) {
      toast.error("Lỗi khi sao chép: " + err.message)
    }
  }

  const handleDelete = async () => {

    if (!deleteId) return
    try {
      await deleteMutation.mutateAsync(deleteId)
      toast.success("Đã xóa phân công")
      setDeleteId(null)
    } catch (err: any) {
      // Handled in hooks
    }
  }

  // ---- Filter ----
  const filtered = tasks.filter(t => {
    if (searchJob && !t.jobId?.toLowerCase().includes(searchJob.toLowerCase())) return false
    if (filterDeviceId !== "all" && t.key !== filterDeviceId) return false
    if (filterStatus !== "all") {
      const st = getTaskStatus(t)
      const map: Record<string, string> = { pending: "Chờ thực hiện", "in-progress": "Đang thực hiện", paused: "Tạm dừng", completed: "Hoàn thành" }
      if (filterStatus !== map[st]) return false
    }
    // Date range filter
    const taskDate = t.date // YYYY-MM-DD
    if (filterStartDate && taskDate < filterStartDate) return false
    if (filterEndDate && taskDate > filterEndDate) return false

    return true

  })

  // ---- Form helper for product select ----
  const handleProductSelect = (productCode: string, setter: typeof setForm) => {
    const p = products.find(pr => pr.code === productCode)
    if (p) setter(f => ({ ...f, productId: p.code, productName: p.name }))
    else setter(f => ({ ...f, productId: productCode, productName: "" }))
  }

  return (
    <AppLayout>
      <div className="space-y-5 p-1">
        {/* ── Header ── */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-800">Phân công sản xuất</h1>
              <p className="text-sm text-slate-500">Quản lý nhiệm vụ sản xuất cho từng thiết bị</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => {}} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </Button>
          </div>
        </div>

        {/* ── Inline Add Form ── */}
        <div className="bg-white border rounded-lg p-5 shadow-sm">
          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-5">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Mã nhiệm vụ sản xuất</Label>
              <Input
                value={form.jobId}
                onChange={e => setForm({ ...form, jobId: e.target.value })}
                className="h-10 border-slate-200"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Mã thiết bị</Label>
              <Select value={form.key} onValueChange={v => setForm({ ...form, key: v })}>
                <SelectTrigger className="h-10 border-slate-200">
                  <SelectValue placeholder="Chọn thiết bị..." />
                </SelectTrigger>
                <SelectContent>
                  {devices.map(d => (
                    <SelectItem key={d.key} value={d.key}>{d.key} - {d.deviceName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Mã sản phẩm <span className="text-red-500">*</span></Label>
              <Select value={form.productId} onValueChange={v => handleProductSelect(v, setForm)}>
                <SelectTrigger className="h-10 border-slate-200">
                  <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
                </SelectTrigger>
                <SelectContent>
                  {products.map(p => (
                    <SelectItem key={p.code} value={p.code}>{p.code} - {p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Sản lượng mục tiêu</Label>
              <Input
                type="number"
                placeholder="Nhập sản lượng mục tiêu"
                value={form.targetQuantity || ""}
                onChange={e => setForm({ ...form, targetQuantity: Number(e.target.value) })}
                className="h-10 border-slate-200"
              />
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Công đoạn</Label>
              <Input
                placeholder="Nhập công đoạn"
                value={form.process}
                onChange={e => setForm({ ...form, process: e.target.value })}
                className="h-10 border-slate-200"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Thời gian tiêu chuẩn (giây)</Label>
              <Input
                type="number"
                placeholder="VD: 3920"
                value={form.standardTime}
                onChange={e => setForm({ ...form, standardTime: e.target.value })}
                className="h-10 border-slate-200"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Ngày sản xuất</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={e => setForm({ ...form, startDate: e.target.value })}
                  className="h-10 border-slate-200 flex-1"
                />
                <span className="text-slate-400">-</span>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={e => setForm({ ...form, endDate: e.target.value })}
                  className="h-10 border-slate-200 flex-1 text-slate-500"
                />
              </div>
            </div>
          </div>

          {/* Row 3 */}
          <div className="mb-6">
            <Label className="text-sm font-semibold text-slate-700 mb-2 block">Ghi chú</Label>
            <Input
              placeholder="Nhập ghi chú"
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              className="h-10 border-slate-200"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setForm(f => ({ ...f, jobId: generateJobId(tasks) }))
                toast.success("Đã sinh Mã nhiệm vụ mới")
              }}
              className="h-10 px-5 text-slate-500 hover:text-slate-700"
            >
              Sinh mã
            </Button>
            <Button

              type="button"
              variant="outline"
              onClick={handleOpenDuplicateFromForm}
              className="h-10 px-5 font-semibold text-slate-700 border-slate-300 shadow-sm"
            >
              <ClipboardList className="w-4 h-4 mr-2" />
              Duplicate
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="h-10 px-8 bg-[#005288] hover:bg-[#004270] text-white font-semibold flex gap-2 items-center shadow-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Phân công
            </Button>
          </div>
        </div>

        {/* ── Filter bar ── */}
        <div className="flex flex-wrap gap-3 bg-white border rounded-lg px-4 py-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm mã nhiệm vụ..."
              value={searchJob}
              onChange={e => setSearchJob(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Select value={filterDeviceId} onValueChange={setFilterDeviceId}>
            <SelectTrigger className="w-[200px] h-9 text-sm">
              <SelectValue placeholder="Tất cả thiết bị" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả thiết bị</SelectItem>
              {devices.map(d => (
                <SelectItem key={d.key} value={d.key}>{d.deviceName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px] h-9 text-sm">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="Chờ thực hiện">Chờ thực hiện</SelectItem>
              <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
              <SelectItem value="Tạm dừng">Tạm dừng</SelectItem>
              <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 border rounded-md px-2 h-9 bg-white">
            <span className="text-[10px] uppercase font-bold text-slate-400">Từ</span>
            <input 
              type="date" 
              className="outline-none text-sm bg-transparent" 
              value={filterStartDate} 
              onChange={e => setFilterStartDate(e.target.value)} 
            />
            <span className="text-slate-300 mx-1">|</span>
            <span className="text-[10px] uppercase font-bold text-slate-400">Đến</span>
            <input 
              type="date" 
              className="outline-none text-sm bg-transparent" 
              value={filterEndDate} 
              onChange={e => setFilterEndDate(e.target.value)} 
            />
          </div>

          {(searchJob || filterDeviceId !== "all" || filterStatus !== "all" || filterStartDate || filterEndDate) && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-9 px-2 text-slate-500 hover:text-red-600" 
              onClick={() => { 
                setSearchJob(""); 
                setFilterDeviceId("all"); 
                setFilterStatus("all");
                setFilterStartDate("");
                setFilterEndDate("");
              }}
            >
              <X className="h-4 w-4 mr-1" /> Xóa lọc
            </Button>
          )}

        </div>

        {/* ── Table ── */}
        <div className="bg-white border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide w-12">STT</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">MÃ NHIỆM VỤ</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">MÃ THIẾT BỊ</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">MÃ SẢN PHẨM</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">CÔNG ĐOẠN</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600 text-xs uppercase tracking-wide">SẢN LƯỢNG</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">NGÀY BẮT ĐẦU</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">NGÀY KẾT THÚC</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">TRẠNG THÁI</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600 text-xs uppercase tracking-wide">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-400">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span>Đang tải dữ liệu...</span>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center text-slate-400">
                      <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" />
                      <p>Chưa có phân công nào</p>
                    </td>
                  </tr>
                ) : filtered.map((task, idx) => {
                  const st = getTaskStatus(task)
                  const cfg = STATUS_CONFIG[st]
                  const startDate = (task as any).startDate || format(new Date(task.date), "yyyy-MM-dd")
                  const endDate = (task as any).endDate || ""
                  return (
                    <tr key={task._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3 font-medium text-blue-600">{task.jobId || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700">{task.key}</div>
                        <div className="text-xs text-slate-400">{task.deviceName}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700">{task.productId || "—"}</div>
                        {task.productName && <div className="text-xs text-slate-400">{task.productName}</div>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{task.process || "—"}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700">
                        {task.targetQuantity ? task.targetQuantity.toLocaleString("vi-VN") : "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{startDate}</td>
                      <td className="px-4 py-3 text-slate-600">{endDate || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.class}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Duplicate"
                            className="h-8 w-8 hover:bg-slate-100 text-slate-500"
                            onClick={() => handleOpenDuplicate(task)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600"
                            onClick={() => handleOpenEdit(task)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-red-50 hover:text-red-600"
                            onClick={() => setDeleteId(task._id || null)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {/* Footer */}
          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t bg-slate-50 text-xs text-slate-500 flex items-center justify-between">
              <span>Hiển thị {filtered.length} / {tasks.length} phân công</span>
              <div className="flex gap-3">
                {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                  <span key={key} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${val.class}`}>
                    {val.label}: {tasks.filter(t => getTaskStatus(t) === key).length}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Add Dialog ── */}
      <AssignmentDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Thêm phân công sản xuất"
        form={form}
        setForm={setForm}
        devices={devices}
        products={products}
        submitting={submitting}
        onSubmit={handleSubmit}
        onProductSelect={(code) => handleProductSelect(code, setForm)}
      />

      {/* ── Edit Dialog ── */}
      <AssignmentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Chỉnh sửa phân công"
        form={editForm}
        setForm={setEditForm}
        devices={devices}
        products={products}
        submitting={submitting}
        onSubmit={handleUpdate}
        onProductSelect={(code) => handleProductSelect(code, setEditForm)}
      />

      {/* ── Delete Confirm ── */}
      <AlertDialog open={!!deleteId} onOpenChange={v => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa phân công</AlertDialogTitle>
            <AlertDialogDescription>
              Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xóa nhiệm vụ này?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDelete}>
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Duplicate Dialog (Exact Design Port) */}
      <Dialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5 text-primary" />
              Sao chép Phân công Sản xuất
            </DialogTitle>
            <DialogDescription>
              Chọn chế độ sao chép nhiệm vụ và cung cấp thông tin cần thiết
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Option 1: Multiple machines for 1 task */}
            <div 
              className={cn(
                "p-4 border-2 rounded-lg cursor-pointer transition-colors",
                duplicateMode === "multi-machine" 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => setDuplicateMode("multi-machine")}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5",
                  duplicateMode === "multi-machine" ? "border-primary" : "border-muted-foreground/50"
                )}>
                  {duplicateMode === "multi-machine" && (
                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </div>
                <div>
                  <div className="font-medium text-sm text-foreground">Nhiều máy cùng làm 1 nhiệm vụ</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Phân công cùng 1 nhiệm vụ cho nhiều thiết bị.
                  </div>
                </div>
              </div>
            </div>

            {/* Option 2: 1 machine for multiple days */}
            <div 
              className={cn(
                "p-4 border-2 rounded-lg cursor-pointer transition-colors",
                duplicateMode === "multi-day" 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => setDuplicateMode("multi-day")}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5",
                  duplicateMode === "multi-day" ? "border-primary" : "border-muted-foreground/50"
                )}>
                  {duplicateMode === "multi-day" && (
                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </div>
                <div>
                  <div className="font-medium text-sm text-foreground">1 máy làm nhiều ngày khác nhau</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Tạo kế hoạch cho cùng thiết bị trong nhiều khoảng thời gian.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-machine form fields */}
          {duplicateMode === "multi-machine" && (
            <div className="space-y-4 pt-4 border-t border-border">
              <div>
                <Label className="text-sm font-medium">Chọn các máy:</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {devices.map(device => (
                    <label 
                      key={device.key} 
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer text-sm transition-colors",
                        selectedMachines.includes(device.key) 
                          ? "border-primary bg-primary/5 text-primary" 
                          : "border-border hover:bg-accent text-muted-foreground"
                      )}
                    >
                      <Checkbox
                        checked={selectedMachines.includes(device.key)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedMachines(prev => [...prev, device.key])
                          } else {
                            setSelectedMachines(prev => prev.filter(id => id !== device.key))
                          }
                        }}
                      />
                      <span>{device.deviceName}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Sản lượng mỗi máy:</Label>
                <Input
                  type="number"
                  placeholder="Để trống = giữ nguyên"
                  value={outputPerMachine}
                  onChange={(e) => setOutputPerMachine(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
          )}

          {/* Multi-day form fields */}
          {duplicateMode === "multi-day" && (
            <div className="space-y-4 pt-4 border-t border-border">
              <div>
                <Label className="text-sm font-medium">Khoảng thời gian:</Label>
                <div className="grid grid-cols-2 gap-3 mt-1.5">
                  <Input
                    type="date"
                    value={duplicateDateRange.from}
                    onChange={(e) => setDuplicateDateRange(prev => ({ ...prev, from: e.target.value }))}
                  />
                  <Input
                    type="date"
                    value={duplicateDateRange.to}
                    onChange={(e) => setDuplicateDateRange(prev => ({ ...prev, to: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-medium">Chu kỳ:</Label>
                  <Select value={duplicateCycle} onValueChange={setDuplicateCycle}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Hàng ngày</SelectItem>
                      <SelectItem value="weekly">Hàng tuần</SelectItem>
                      <SelectItem value="monthly">Hàng tháng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-medium">Sản lượng mỗi ngày:</Label>
                  <Input
                    type="number"
                    value={outputPerDay}
                    onChange={(e) => setOutputPerDay(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDuplicateDialogOpen(false)}>
              Hủy
            </Button>
            <Button 
              className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[140px]"
              disabled={submitting || !duplicateMode || (duplicateMode === "multi-machine" && selectedMachines.length === 0)}
              onClick={handleConfirmDuplicate}
            >
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Copy className="w-4 h-4 mr-2" />}
              Xác nhận Sao chép
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </AppLayout>

  )
}

// ── Shared Dialog Form ──
interface AssignmentDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: string
  form: FormData
  setForm: React.Dispatch<React.SetStateAction<FormData>>
  devices: Device[]
  products: Product[]
  submitting: boolean
  onSubmit: () => void
  onProductSelect: (code: string) => void
}

function AssignmentDialog({
  open, onOpenChange, title, form, setForm,
  devices, products, submitting, onSubmit, onProductSelect
}: AssignmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Row 1: Job ID + Thiết bị */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Mã nhiệm vụ <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.jobId}
                onChange={e => setForm(f => ({ ...f, jobId: e.target.value }))}
                placeholder="JOB260317001"
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Thiết bị <span className="text-red-500">*</span>
              </Label>
              <Select value={form.key} onValueChange={v => setForm(f => ({ ...f, key: v }))}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Chọn thiết bị" />
                </SelectTrigger>
                <SelectContent>
                  {devices.map(d => (
                    <SelectItem key={d.key} value={d.key}>
                      {d.deviceName} ({d.key})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 2: Mã SP + Tên SP */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Mã sản phẩm</Label>
              <Select value={form.productId} onValueChange={onProductSelect}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Chọn hoặc nhập mã SP" />
                </SelectTrigger>
                <SelectContent>
                  {products.map(p => (
                    <SelectItem key={p._id || p.code} value={p.code}>
                      {p.code} – {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Tên sản phẩm</Label>
              <Input
                value={form.productName}
                onChange={e => setForm(f => ({ ...f, productName: e.target.value }))}
                placeholder="Tự động điền hoặc nhập thủ công"
                className="h-10"
              />
            </div>
          </div>

          {/* Row 3: Công đoạn + Sản lượng */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Công đoạn</Label>
              <Input
                value={form.process}
                onChange={e => setForm(f => ({ ...f, process: e.target.value }))}
                placeholder="VD: Phay CNC, Tiện, Mài..."
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Sản lượng mục tiêu</Label>
              <Input
                type="number"
                min={0}
                value={form.targetQuantity}
                onChange={e => setForm(f => ({ ...f, targetQuantity: Number(e.target.value) }))}
                className="h-10"
              />
            </div>
          </div>

          {/* Row 4: Ngày bắt đầu + Ngày kết thúc */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Ngày bắt đầu</Label>
              <Input
                type="date"
                value={form.startDate}
                onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Ngày kết thúc</Label>
              <Input
                type="date"
                value={form.endDate}
                onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                className="h-10"
              />
            </div>
          </div>

          {/* Row 5: Thời gian tiêu chuẩn + Ghi chú */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">TG Tiêu chuẩn (giây)</Label>
              <Input
                type="number"
                min={0}
                value={form.standardTime}
                onChange={e => setForm(f => ({ ...f, standardTime: e.target.value }))}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Ghi chú</Label>
              <Input
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="h-10"
              />
            </div>
          </div>

          {/* Row 5: Trạng thái */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Trạng thái</Label>
            <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Chờ thực hiện">Chờ thực hiện</SelectItem>
                <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
                <SelectItem value="Tạm dừng">Tạm dừng</SelectItem>
                <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Hủy bỏ
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 min-w-[100px]" onClick={onSubmit} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Lưu"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
