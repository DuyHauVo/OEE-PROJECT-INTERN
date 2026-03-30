"use client"

import { useState, useCallback, useMemo } from "react"
import {
  useCreateWorkShiftMutation,
  useDeleteWorkShiftMutation,
  useUpdateWorkShiftMutation,
  useWorkShiftsQuery,
} from "@/features/work-shifts/hooks/useWorkShifts"
import type { CreateWorkShiftDto } from "@/features/work-shifts/api/work-shifts.api"
import { useBreakTimeValidation } from "@/features/work-shifts/hooks/useBreakTimeValidation"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, type Column } from "@/components/oee/data-table"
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

const HH_MM = /^\d{2}:\d{2}$/

function shiftFormToDto(data: Omit<WorkShift, "id">): CreateWorkShiftDto {
  const breakTimes = data.breakTimes
    .filter(
      (b) =>
        HH_MM.test(b.from.trim()) && HH_MM.test(b.to.trim()),
    )
    .map(({ from, to }) => ({ from: from.trim(), to: to.trim() }))
  return {
    code: data.code.trim(),
    name: data.name.trim(),
    startTime: data.startTime.trim(),
    endTime: data.endTime.trim(),
    breakTimes,
    status: data.status === "inactive" ? "INACTIVE" : "ACTIVE",
  }
}

function suggestNextCode(shifts: WorkShift[]): string {
  let max = 0
  for (const s of shifts) {
    const m = /^CA(\d+)$/i.exec(s.code.trim())
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `CA${String(max + 1).padStart(3, "0")}`
}

// ---- Custom Add/Edit Dialog ----
interface ShiftDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  initial: WorkShift | null
  onSubmit: (data: Omit<WorkShift, "id">) => void | Promise<void>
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
    breakTimes: [],
    status: "active",
  }

  const [form, setForm] = useState<Omit<WorkShift, "id">>(
    initial ? { ...initial } : blank
  )

  const { isValid, error } = useBreakTimeValidation(
    form.startTime,
    form.endTime,
    form.breakTimes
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

  const handleSubmit = async () => {
    if (!form.code.trim() || !form.name.trim() || !form.startTime || !form.endTime)
      return
    try {
      await Promise.resolve(onSubmit(form))
      onOpenChange(false)
    } catch {
      // Mutations surface toast; keep dialog open
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[620px] p-0 gap-0 bg-background border-border">
        {/* Header */}
        <DialogHeader className="px-6 py-5 border-b border-border flex flex-row items-center gap-4 space-y-0">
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
          {/* Row 1: Shift code + shift name */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-foreground">
                Mã ca <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.code}
                onChange={(e) => setField("code", e.target.value)}
                placeholder="CA005"
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-foreground">
                Tên ca làm việc <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="VD: Ca sáng, Ca đêm..."
                className="h-10"
              />
            </div>
          </div>

          {/* Row 2: Shift working hours */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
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
                  onChange={(e) => setField("startTime", e.target.value)}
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
                  onChange={(e) => setField("endTime", e.target.value)}
                  className="h-10"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Break times within shift */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Thời gian nghỉ trong ca
            </p>
            <div className="border rounded-lg p-3 space-y-2 bg-secondary/30">
              {form.breakTimes.length === 0 ? (
                <p className="text-sm text-muted-foreground py-1">
                  Không có giờ nghỉ — bấm &quot;Thêm thời gian nghỉ&quot; nếu cần.
                </p>
              ) : (
                form.breakTimes.map((bt) => (
                  <div key={bt.id} className="flex items-center gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">Từ giờ</Label>
                      <Input
                        type="time"
                        value={bt.from}
                        onChange={(e) => updateBreak(bt.id, "from", e.target.value)}
                        className="h-9 bg-background"
                      />
                    </div>
                    <span className="mt-5 text-muted-foreground/60 shrink-0">→</span>
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">Đến giờ</Label>
                      <Input
                        type="time"
                        value={bt.to}
                        onChange={(e) => updateBreak(bt.id, "to", e.target.value)}
                        className="h-9 bg-background"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="mt-5 h-9 w-9 shrink-0 hover:bg-destructive/10 hover:text-destructive text-muted-foreground"
                      onClick={() => removeBreak(bt.id)}
                      type="button"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={addBreak}
                className="mt-1 border-dashed text-primary hover:bg-primary/10 hover:text-primary gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm thời gian nghỉ
              </Button>
            </div>
            {error && (
              <p className="text-xs text-destructive mt-1.5">{error}</p>
            )}
          </div>

          {/* Row 4: Status */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wide text-foreground">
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
        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-secondary/20">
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
            className="gap-1.5 text-status-idle border-status-idle/30 hover:bg-status-idle/10"
          >
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isValid || !form.code.trim() || !form.name.trim() || !form.startTime || !form.endTime}
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Save className="h-4 w-4" />
            Lưu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const columns: Column<WorkShift>[] = [
  {
    key: "code",
    header: "MÃ CA",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN CA LÀM VIỆC",
  },
  {
    key: "startTime",
    header: "GIỜ BẮT ĐẦU",
  },
  {
    key: "endTime",
    header: "GIỜ KẾT THÚC",
  },
  {
    key: "breakTimes",
    header: "THỜI GIAN NGHỈ",
    render: (item) => (
      item.breakTimes.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {item.breakTimes.map((bt) => (
            <span
              key={bt.id}
              className="inline-flex items-center gap-1 text-[11px] bg-secondary text-secondary-foreground border border-border/50 rounded px-1.5 py-0.5"
            >
              {bt.from} – {bt.to}
            </span>
          ))}
        </div>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      )
    )
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => (
      <Badge
        variant="outline"
        className={
          item.status === "active"
            ? "text-status-running border-status-running/30 bg-status-running/10"
            : "text-destructive border-destructive/30 bg-destructive/10"
        }
      >
        {item.status === "active" ? "Hoạt động" : "Ngừng hoạt động"}
      </Badge>
    ),
  },
]

// ---- Main Page ----
export default function WorkShiftsPage() {
  const { data: shifts = [] } = useWorkShiftsQuery()
  const createMutation = useCreateWorkShiftMutation()
  const updateMutation = useUpdateWorkShiftMutation()
  const deleteMutation = useDeleteWorkShiftMutation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WorkShift | null>(null)
  const [deletingItem, setDeletingItem] = useState<WorkShift | null>(null)

  const nextCode = useMemo(() => suggestNextCode(shifts), [shifts])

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
    async (data: Omit<WorkShift, "id">) => {
      const dto = shiftFormToDto(data)
      if (editingItem) {
        await updateMutation.mutateAsync({ id: editingItem.id, dto })
      } else {
        await createMutation.mutateAsync(dto)
      }
    },
    [editingItem, createMutation, updateMutation],
  )

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      await deleteMutation.mutateAsync(deletingItem.id)
    }
    setDeleteOpen(false)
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
        <DataTable
          columns={columns}
          data={shifts}
          searchPlaceholder="Tìm theo tên hoặc mã ca..."
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          exportFileName="ca_lam_viec"
          displayKey="name"
          secondaryKey="code"
        />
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
        description={`Bạn có chắc muốn xóa ca làm việc "${deletingItem?.name}"?`}
      />
    </>
  )
}
