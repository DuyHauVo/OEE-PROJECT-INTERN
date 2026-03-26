"use client"

import { useState, useCallback, useEffect } from "react"
import { useWorkShifts } from "@/features/work-shifts/hooks/useWorkShifts"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import type { WorkShift, BreakTime } from "@/lib/types"
import {
  Clock,
  Plus,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  Save,
  Upload,
  Download,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

// ---- Helper ----
function nextId() {
  return `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function emptyBreak(): BreakTime {
  return { id: nextId(), from: "", to: "" }
}

// ---- Columns rendered inside the page table ----
function StatusBadge({ status }: { status: "active" | "inactive" }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "text-xs font-medium",
        status === "active"
          ? "bg-green-100 text-green-700"
          : "bg-slate-100 text-slate-500"
      )}
    >
      {status === "active" ? "Hoạt động" : "Ngừng hoạt động"}
    </Badge>
  )
}

// ---- Custom Add/Edit Dialog ----
interface ShiftDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  initial: WorkShift | null
  onSubmit: (data: Omit<WorkShift, "id">) => void
  nextCode: string
}

function ShiftDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
  nextCode,
}: ShiftDialogProps) {
  const isEditing = !!initial

  const blank: Omit<WorkShift, "id"> = {
    code: nextCode,
    name: "",
    startTime: "",
    endTime: "",
    breakTimes: [emptyBreak()],
    status: "active",
  }

  const [form, setForm] = useState<Omit<WorkShift, "id">>(
    initial ? { ...initial } : blank
  )

  // Reset when dialog opens
  const handleOpenChange = (v: boolean) => {
    if (v) setForm(initial ? { ...initial } : blank)
    onOpenChange(v)
  }

  const handleReset = () => setForm(initial ? { ...initial } : blank)

  const setField = <K extends keyof Omit<WorkShift, "id">>(
    key: K,
    value: Omit<WorkShift, "id">[K]
  ) => setForm((f) => ({ ...f, [key]: value }))

  // Break time helpers
  const addBreak = () =>
    setForm((f) => ({ ...f, breakTimes: [...f.breakTimes, emptyBreak()] }))

  const removeBreak = (id: string) =>
    setForm((f) => ({
      ...f,
      breakTimes: f.breakTimes.filter((b) => b.id !== id),
    }))

  const updateBreak = (id: string, field: "from" | "to", value: string) =>
    setForm((f) => ({
      ...f,
      breakTimes: f.breakTimes.map((b) =>
        b.id === id ? { ...b, [field]: value } : b
      ),
    }))

  const handleSubmit = () => {
    if (!form.code.trim() || !form.name.trim() || !form.startTime || !form.endTime)
      return
    onSubmit(form)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[620px] p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 py-5 border-b flex flex-row items-start gap-4 space-y-0">
          <div className="p-2 rounded-lg bg-violet-100">
            <Clock className="h-5 w-5 text-violet-600" />
          </div>
          <div className="flex-1">
            <DialogTitle className="text-base font-semibold text-slate-800">
              {isEditing ? "Chỉnh sửa: Ca làm việc" : "Thêm mới: Ca làm việc"}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500 mt-0.5">
              Nhập thông tin để {isEditing ? "cập nhật" : "thêm"} bản ghi mới
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Row 1: Mã ca + Tên ca */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Mã ca <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.code}
                onChange={(e) => setField("code", e.target.value)}
                placeholder="CA005"
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Tên ca làm việc <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="VD: Ca sáng, Ca đêm..."
                className="h-10"
              />
            </div>
          </div>

          {/* Row 2: Thời gian ca làm việc */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Thời gian ca làm việc
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-500">
                  Giờ bắt đầu <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setField("startTime", e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-500">
                  Giờ kết thúc <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setField("endTime", e.target.value)}
                  className="h-10"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Thời gian nghỉ trong ca */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Thời gian nghỉ trong ca
            </p>
            <div className="border rounded-lg p-3 space-y-2 bg-slate-50">
              {form.breakTimes.map((bt) => (
                <div key={bt.id} className="flex items-center gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-slate-500">Từ giờ</Label>
                    <Input
                      type="time"
                      value={bt.from}
                      onChange={(e) => updateBreak(bt.id, "from", e.target.value)}
                      className="h-9 bg-white"
                    />
                  </div>
                  <span className="mt-5 text-slate-400 shrink-0">→</span>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-slate-500">Đến giờ</Label>
                    <Input
                      type="time"
                      value={bt.to}
                      onChange={(e) => updateBreak(bt.id, "to", e.target.value)}
                      className="h-9 bg-white"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-5 h-9 w-9 shrink-0 hover:bg-red-100 hover:text-red-500"
                    onClick={() => removeBreak(bt.id)}
                    disabled={form.breakTimes.length === 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={addBreak}
                className="mt-1 border-dashed border-violet-400 text-violet-600 hover:bg-violet-50 hover:text-violet-700 gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm thời gian nghỉ
              </Button>
            </div>
          </div>

          {/* Row 4: Trạng thái */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Trạng thái
            </Label>
            <Select
              value={form.status}
              onValueChange={(v) => setField("status", v as "active" | "inactive")}
            >
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Hoạt động</SelectItem>
                <SelectItem value="inactive">Ngừng hoạt động</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-slate-50">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="gap-1.5"
          >
            <X className="h-4 w-4" />
            Hủy Bỏ
          </Button>
          <Button
            variant="outline"
            onClick={handleReset}
            className="gap-1.5 border-amber-400 text-amber-600 hover:bg-amber-50"
          >
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <Button
            onClick={handleSubmit}
            className="gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
          >
            <Save className="h-4 w-4" />
            Lưu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ---- Main Page ----
export default function WorkShiftsPage() {
  const { data: shiftsData } = useWorkShifts()
  const [shifts, setShifts] = useState<WorkShift[]>([])
  useEffect(() => {
    if (shiftsData) setShifts(shiftsData)
  }, [shiftsData])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WorkShift | null>(null)
  const [deletingItem, setDeletingItem] = useState<WorkShift | null>(null)
  const [search, setSearch] = useState("")

  const nextCode = `CA${String(shifts.length + 1).padStart(3, "0")}`

  const filtered = shifts.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase())
  )

  const handleAdd = () => {
    setEditingItem(null)
    setDialogOpen(true)
  }
  const handleEdit = (item: WorkShift) => {
    setEditingItem(item)
    setDialogOpen(true)
  }
  const handleDelete = (item: WorkShift) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = useCallback(
    (data: Omit<WorkShift, "id">) => {
      if (editingItem) {
        setShifts((prev) =>
          prev.map((s) => (s.id === editingItem.id ? { ...s, ...data } : s))
        )
      } else {
        setShifts((prev) => [...prev, { id: `shift-${Date.now()}`, ...data }])
      }
    },
    [editingItem]
  )

  const handleConfirmDelete = async () => {
    if (deletingItem) setShifts((prev) => prev.filter((s) => s.id !== deletingItem.id))
  }

  return (
    <>
      <MasterDataLayout
        title="Ca làm việc"
        description="Quản lý danh mục dữ liệu cơ bản cho module ca làm việc trong hệ thống MES"
        icon={Clock}
        iconColor="bg-chart-4/15 text-chart-4"
        totalRecords={shifts.length}
      >
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <Input
            placeholder="Tìm kiếm theo tên hoặc mã ca..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs h-9 border-slate-300"
          />
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 border-slate-300 text-slate-700"
            >
              <Upload className="h-4 w-4 mr-2" />
              Nhập File
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 border-slate-300 text-slate-700"
            >
              <Download className="h-4 w-4 mr-2" />
              Xuất File
            </Button>
            <Button
              onClick={handleAdd}
              className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white h-9"
            >
              <Plus className="h-4 w-4" />
              Thêm Mới
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700 w-8">
                  <input type="checkbox" className="rounded border-slate-300" />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Mã ca
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Tên ca làm việc
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Giờ bắt đầu
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Giờ kết thúc
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Thời gian nghỉ
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                filtered.map((shift) => (
                  <tr
                    key={shift.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <input type="checkbox" className="rounded border-slate-300" />
                    </td>
                    <td className="px-4 py-3 font-medium text-blue-600">
                      {shift.code}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{shift.name}</td>
                    <td className="px-4 py-3 text-slate-600">{shift.startTime}</td>
                    <td className="px-4 py-3 text-slate-600">{shift.endTime}</td>
                    <td className="px-4 py-3">
                      {shift.breakTimes.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {shift.breakTimes.map((bt) => (
                            <span
                              key={bt.id}
                              className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-600 border border-slate-200 rounded px-1.5 py-0.5"
                            >
                              {bt.from} – {bt.to}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                          onClick={() => handleEdit(shift)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          onClick={() => handleDelete(shift)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination info */}
        <p className="text-xs text-muted-foreground mt-3">
          Hiển thị {filtered.length} / {shifts.length} bản ghi
        </p>
      </MasterDataLayout>

      <ShiftDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editingItem}
        onSubmit={handleSubmit}
        nextCode={nextCode}
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingItem?.name || ""}
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}

