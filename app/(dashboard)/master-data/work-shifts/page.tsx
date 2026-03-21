"use client"

import { useState, useCallback, useEffect } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { productionApi } from "@/lib/api/production.api"
import type { WorkShift, BreakTime } from "@/lib/types"
import { Clock, Plus, Pencil, Trash2, X, RotateCcw, Save, Upload, Download, Loader2 } from "lucide-react"
import { toast } from "sonner"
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

export interface UIWorkShift extends WorkShift {
  id: string
  _id?: string
}

// ---- Helper ----
function nextId() {
  return `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function emptyBreak(): BreakTime {
  return { _id: nextId(), startTime: "", endTime: "" }
}

// ---- Columns rendered inside the page table ----
function StatusBadge({ status }: { status: "active" | "inactive" }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[10px] font-bold uppercase tracking-wider",
        status === "active"
          ? "bg-success/10 text-success border-success/20"
          : "bg-muted text-muted-foreground border-border"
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
  initial: UIWorkShift | null
  onSubmit: (data: Omit<UIWorkShift, "id" | "_id">) => void
  nextCode: string
}

function ShiftDialog({ open, onOpenChange, initial, onSubmit, nextCode }: ShiftDialogProps) {
  const isEditing = !!initial

  const blank: Omit<UIWorkShift, "id" | "_id"> = {
    shiftCode: nextCode,
    shiftName: "",
    startTime: "",
    endTime: "",
    breakTime: [emptyBreak()],
  }

  const [form, setForm] = useState<Omit<UIWorkShift, "id" | "_id">>(
    initial ? { ...initial } : blank
  )

  // Reset when dialog opens
  const handleOpenChange = (v: boolean) => {
    if (v) setForm(initial ? { ...initial } : blank)
    onOpenChange(v)
  }

  // Đồng bộ form state khi initial (item đang sửa) thay đổi
  useEffect(() => {
    setForm(initial ? { ...initial } : blank)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  const handleReset = () => setForm(initial ? { ...initial } : blank)

  const setField = <K extends keyof Omit<UIWorkShift, "id" | "_id">>(key: K, value: Omit<UIWorkShift, "id" | "_id">[K]) =>
    setForm((f: any) => ({ ...f, [key]: value }))

  // Break time helpers
  const addBreak = () =>
    setForm((f: any) => ({ ...f, breakTime: [...f.breakTime, emptyBreak()] }))

  const removeBreak = (id: string) =>
    setForm((f: any) => ({ ...f, breakTime: f.breakTime.filter((b: any) => b._id !== id) }))

  const updateBreak = (id: string, field: "startTime" | "endTime", value: string) =>
    setForm((f: any) => ({
      ...f,
      breakTime: f.breakTime.map((b: any) => b._id === id ? { ...b, [field]: value } : b),
    }))

  const handleSubmit = () => {
    if (!form.shiftCode.trim() || !form.shiftName.trim() || !form.startTime || !form.endTime) return
    onSubmit(form)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[620px] p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 py-5 border-b flex flex-row items-start gap-4 space-y-0">
          <div className="p-2 rounded-lg bg-primary/10">
            <Clock className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <DialogTitle className="text-base font-semibold text-foreground">
              {isEditing ? "Chỉnh sửa: Ca làm việc" : "Thêm mới: Ca làm việc"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-0.5">
              Nhập thông tin để {isEditing ? "cập nhật" : "thêm"} bản ghi mới
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Row 1: Mã ca + Tên ca */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Mã ca <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.shiftCode}
                onChange={e => setField("shiftCode", e.target.value)}
                placeholder="CA005"
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Tên ca làm việc <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.shiftName}
                onChange={e => setField("shiftName", e.target.value)}
                placeholder="VD: Ca sáng, Ca đêm..."
                className="h-10"
              />
            </div>
          </div>

          {/* Row 2: Thời gian ca làm việc */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Thời gian ca làm việc
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Giờ bắt đầu <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={e => setField("startTime", e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Giờ kết thúc <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={e => setField("endTime", e.target.value)}
                  className="h-10"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Thời gian nghỉ trong ca */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Thời gian nghỉ trong ca
            </p>
            <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
              {form.breakTime.map((bt: any, idx: number) => (
                <div key={bt._id} className="flex items-center gap-2">
                <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Từ giờ</Label>
                    <Input
                      type="time"
                      value={bt.startTime}
                      onChange={e => updateBreak(bt._id, "startTime", e.target.value)}
                      className="h-9 bg-card border-border"
                    />
                  </div>
                  <span className="mt-5 text-muted-foreground/50 shrink-0">→</span>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Đến giờ</Label>
                    <Input
                      type="time"
                      value={bt.endTime}
                      onChange={e => updateBreak(bt._id, "endTime", e.target.value)}
                      className="h-9 bg-card border-border"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-5 h-9 w-9 shrink-0 hover:bg-red-100 hover:text-red-500"
                    onClick={() => removeBreak(bt._id)}
                    disabled={form.breakTime.length === 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={addBreak}
                className="mt-1 border-dashed border-primary/40 text-primary hover:bg-primary/10 hover:text-primary gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm thời gian nghỉ
              </Button>
            </div>
          </div>

          {/* Row 4 (Removed status) */}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-slate-50">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="gap-1.5">
            <X className="h-4 w-4" />
            Hủy Bỏ
          </Button>
          <Button variant="outline" onClick={handleReset} className="gap-1.5 border-amber-400 text-amber-600 hover:bg-amber-50">
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <Button onClick={handleSubmit} className="gap-1.5 bg-primary hover:bg-primary/90 text-white">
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
  const [shifts, setShifts] = useState<UIWorkShift[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<UIWorkShift | null>(null)
  const [deletingItem, setDeletingItem] = useState<UIWorkShift | null>(null)
  const [search, setSearch] = useState("")

  const fetchShifts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await productionApi.getShifts()
      if (Array.isArray(data)) {
        const uiData = data.map((item: any) => ({ ...item, id: item._id || item.id })) as UIWorkShift[]
        setShifts(uiData)
      } else {
        setShifts([])
      }
    } catch (e: any) {
      toast.error("Lỗi tải danh sách ca làm việc: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchShifts()
  }, [fetchShifts])

  const nextCode = `CA${String(shifts.length + 1).padStart(3, "0")}`

  const filtered = shifts.filter((s: UIWorkShift) =>
    s.shiftName?.toLowerCase().includes(search.toLowerCase()) ||
    s.shiftCode?.toLowerCase().includes(search.toLowerCase())
  )

  const handleAdd = () => { setEditingItem(null); setDialogOpen(true) }
  const handleEdit = (item: UIWorkShift) => { setEditingItem(item); setDialogOpen(true) }
  const handleDelete = (item: UIWorkShift) => { setDeletingItem(item); setDeleteOpen(true) }

  const handleSubmit = useCallback(async (data: Omit<UIWorkShift, "id" | "_id">) => {
    try {
      if (editingItem && editingItem._id) {
        await productionApi.updateShift(editingItem._id, data)
        toast.success("Cập nhật thành công")
      } else {
        await productionApi.createShift(data)
        toast.success("Tạo mới thành công")
      }
      fetchShifts()
    } catch (e: any) {
      console.error(e)
    }
  }, [editingItem, fetchShifts])

  const handleConfirmDelete = async () => {
    if (!deletingItem || !deletingItem._id) return
    try {
      await productionApi.deleteShift(deletingItem._id)
      toast.success("Xóa thành công")
      fetchShifts()
      setDeleteOpen(false)
    } catch (e: any) {
      console.error(e)
    }
  }

  return (
    <AppLayout>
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
            onChange={e => setSearch(e.target.value)}
            className="max-w-xs h-9 bg-card border-border"
          />
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9 border-slate-300 text-slate-700">
              <Upload className="h-4 w-4 mr-2" />
              Nhập File
            </Button>
            <Button variant="outline" size="sm" className="h-9 border-slate-300 text-slate-700">
              <Download className="h-4 w-4 mr-2" />
              Xuất File
            </Button>
            <Button
              onClick={handleAdd}
              className="gap-1.5 bg-primary hover:bg-primary/90 text-white h-9"
            >
              <Plus className="h-4 w-4" />
              Thêm Mới
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu ca làm việc...</span>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground w-8">
                  <input type="checkbox" className="rounded border-border bg-card" />
                </th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Mã ca</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tên ca làm việc</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Giờ bắt đầu</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Giờ kết thúc</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Thời gian nghỉ</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : filtered.map((shift: UIWorkShift) => (
                <tr key={shift.id} className="hover:bg-accent/5 transition-colors">
                  <td className="px-4 py-3">
                    <input type="checkbox" className="rounded border-border bg-card" />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-primary group-hover:text-primary/80 transition-colors">
                      {shift.shiftCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{shift.shiftName}</td>
                  <td className="px-4 py-3 text-slate-600">{shift.startTime}</td>
                  <td className="px-4 py-3 text-slate-600">{shift.endTime}</td>
                  <td className="px-4 py-3">
                    {shift.breakTime && shift.breakTime.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {shift.breakTime.map((bt: any) => (
                          <span key={bt._id || `bt-${Math.random()}`} className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 rounded px-1.5 py-0.5">
                            {bt.startTime} – {bt.endTime}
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
              ))}
            </tbody>
          </table>
        </div>
        )}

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
        title={deletingItem?.shiftName || ""}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  )
}
