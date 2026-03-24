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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Pencil, Trash2, Plus, Loader2, RefreshCw, ClipboardList, Search, X } from "lucide-react"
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

  // Add dialog
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState<FormData>(emptyForm())

  // Edit dialog
  const [editTask, setEditTask] = useState<ProductionTask | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<FormData>(emptyForm())

  // Delete confirm
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // ---- Auto-generate Job ID ----
  const generateJobId = useCallback((existingTasks: ProductionTask[]) => {
    const today = new Date()
    const yymmdd = format(today, "yyMMdd")
    const prefix = `JOB${yymmdd}`
    const nums = existingTasks
      .filter(t => t.jobId?.startsWith(prefix))
      .map(t => parseInt((t.jobId || "").slice(-3)))
      .filter(n => !isNaN(n))
    const max = nums.length > 0 ? Math.max(...nums) : 0
    return `${prefix}${String(max + 1).padStart(3, "0")}`
  }, [])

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

  // ---- Delete ----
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
              variant="outline"
              onClick={() => {
                setForm(f => ({ ...f, jobId: generateJobId(tasks) }))
                toast.success("Đã sinh Mã nhiệm vụ mới")
              }}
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
          {(searchJob || filterDeviceId !== "all" || filterStatus !== "all") && (
            <Button variant="ghost" size="sm" className="h-9 px-2 text-slate-500" onClick={() => { setSearchJob(""); setFilterDeviceId("all"); setFilterStatus("all") }}>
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
