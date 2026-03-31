"use client"

import { useMemo, useState } from "react"
import {
  useCreateWorkScheduleMutation,
  useDeleteWorkScheduleMutation,
  useUpdateWorkScheduleMutation,
  useWorkSchedulesQuery,
} from "@/features/work-schedules/hooks/useWorkSchedules"
import { useWorkShiftsQuery } from "@/features/work-shifts/hooks/useWorkShifts"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"
import type { WorkDayOfWeek, WorkSchedule } from "@/lib/types"
import { WORK_DAY_OF_WEEK_VALUES } from "@/lib/types"

const DAY_LABEL_VI: Record<WorkDayOfWeek, string> = {
  Monday: "T2",
  Tuesday: "T3",
  Wednesday: "T4",
  Thursday: "T5",
  Friday: "T6",
  Saturday: "T7",
  Sunday: "CN",
}

const WORK_DAYS_OPTIONS = WORK_DAY_OF_WEEK_VALUES.map((value) => ({
  value,
  label: DAY_LABEL_VI[value],
}))

function suggestNextCode(schedules: WorkSchedule[]): string {
  let max = 0
  for (const s of schedules) {
    const m = /^LV(\d+)$/i.exec(s.code.trim())
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `LV${String(max + 1).padStart(3, "0")}`
}

function scheduleStatusToUi(s: WorkSchedule["status"]): "active" | "inactive" {
  return s === "INACTIVE" ? "inactive" : "active"
}

function uiStatusToApi(s: "active" | "inactive"): "ACTIVE" | "INACTIVE" {
  return s === "inactive" ? "INACTIVE" : "ACTIVE"
}

export default function WorkSchedulesPage() {
  const { data: items = [], isLoading } = useWorkSchedulesQuery()
  const { data: shifts = [] } = useWorkShiftsQuery()
  const createMut = useCreateWorkScheduleMutation()
  const updateMut = useUpdateWorkScheduleMutation()
  const deleteMut = useDeleteWorkScheduleMutation()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")

  const shiftLabelById = useMemo(() => {
    const m = new Map<string, string>()
    shifts.forEach((s) =>
      m.set(s.id, `${s.code} — ${s.name} (${s.startTime}-${s.endTime})`),
    )
    return m
  }, [shifts])

  const columns: Column<WorkSchedule>[] = useMemo(
    () => [
      {
        key: "code",
        header: "MÃ LỊCH",
        render: (item) => (
          <span className="text-primary font-medium">{item.code}</span>
        ),
      },
      { key: "name", header: "TÊN LỊCH" },
      {
        key: "shiftIds",
        header: "CA ÁP DỤNG",
        render: (item) => (
          <div className="flex flex-wrap gap-1">
            {item.shiftIds.map((id) => (
              <span
                key={id}
                className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs text-slate-700"
              >
                {shiftLabelById.get(id) ?? id}
              </span>
            ))}
          </div>
        ),
      },
      {
        key: "workDays",
        header: "NGÀY LÀM",
        render: (item) => (
          <span className="text-slate-700">
            {item.workDays.map((d) => DAY_LABEL_VI[d]).join(", ")}
          </span>
        ),
      },
      { key: "effectiveFrom", header: "HIỆU LỰC TỪ" },
      { key: "effectiveTo", header: "HIỆU LỰC ĐẾN" },
      {
        key: "status",
        header: "TRẠNG THÁI",
        render: (item) => (
          <StatusBadge status={scheduleStatusToUi(item.status)} />
        ),
      },
    ],
    [shiftLabelById],
  )

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WorkSchedule | null>(null)
  const [deletingItem, setDeletingItem] = useState<WorkSchedule | null>(null)

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    selectedShifts: [] as string[],
    selectedDays: [] as WorkDayOfWeek[],
    effectiveFrom: "",
    effectiveTo: "",
    status: "active" as "active" | "inactive",
  })

  const saving = createMut.isPending || updateMut.isPending

  const handleAdd = () => {
    setEditingItem(null)
    setFormData({
      code: suggestNextCode(items),
      name: "",
      description: "",
      selectedShifts: [],
      selectedDays: [],
      effectiveFrom: "",
      effectiveTo: "",
      status: "active",
    })
    setFormOpen(true)
  }

  const handleEdit = (item: WorkSchedule) => {
    setEditingItem(item)
    setFormData({
      code: item.code,
      name: item.name,
      description: item.description ?? "",
      selectedShifts: [...item.shiftIds],
      selectedDays: [...item.workDays],
      effectiveFrom: item.effectiveFrom,
      effectiveTo: item.effectiveTo,
      status: scheduleStatusToUi(item.status),
    })
    setFormOpen(true)
  }

  const handleDelete = (item: WorkSchedule) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    await deleteMut.mutateAsync(deletingItem.id)
    setDeleteOpen(false)
    setDeletingItem(null)
  }

  const handleShiftToggle = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedShifts: prev.selectedShifts.includes(id)
        ? prev.selectedShifts.filter((x) => x !== id)
        : [...prev.selectedShifts, id],
    }))
  }

  const handleDayToggle = (day: WorkDayOfWeek) => {
    setFormData((prev) => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(day)
        ? prev.selectedDays.filter((x) => x !== day)
        : [...prev.selectedDays, day],
    }))
  }

  const handleReset = () => {
    if (editingItem) {
      handleEdit(editingItem)
    } else {
      handleAdd()
    }
  }

  const handleSubmit = async () => {
    const dto = {
      code: formData.code.trim(),
      name: formData.name.trim(),
      description: formData.description.trim(),
      shiftIds: [...formData.selectedShifts],
      workDays: [...formData.selectedDays] as WorkDayOfWeek[],
      effectiveFrom: formData.effectiveFrom,
      effectiveTo: formData.effectiveTo,
      status: uiStatusToApi(formData.status),
    }
    if (editingItem) {
      await updateMut.mutateAsync({ id: editingItem.id, dto })
    } else {
      await createMut.mutateAsync(dto)
    }
    setFormOpen(false)
  }

  return (
    <>
      <MasterDataLayout
        title="Lịch làm việc"
        description="Quản lý lịch làm việc và ca áp dụng"
        icon={Calendar}
        iconColor="bg-chart-2/15 text-chart-2"
        totalRecords={items.length}
      >
        <DataTable
          columns={columns}
          data={items}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã lịch..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="lich_lam_viec"
          displayKey="name"
          secondaryKey="code"
        />
        {isLoading && (
          <p className="text-sm text-muted-foreground mt-2">Đang tải…</p>
        )}
      </MasterDataLayout>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[760px] p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {editingItem ? "Chỉnh sửa lịch làm việc" : "Thêm lịch làm việc"}
            </DialogTitle>
            <DialogDescription>
              Thiết lập ca áp dụng, ngày làm việc và khoảng thời gian hiệu lực
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Mã lịch <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.code}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, code: e.target.value }))
                  }
                  className="mt-2"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Tên lịch <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-2 block">
                Mô tả
              </Label>
              <Textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Nhập mô tả (tuỳ chọn)"
                rows={2}
                className="resize-none"
              />
            </div>

            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">
                Trạng thái
              </Label>
              <Select
                value={formData.status}
                onValueChange={(v) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: v as "active" | "inactive",
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Hoạt động</SelectItem>
                  <SelectItem value="inactive">Ngừng hoạt động</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">
                Ngày làm việc <span className="text-red-500">*</span>
              </Label>
              <div className="flex flex-wrap gap-3">
                {WORK_DAYS_OPTIONS.map((d) => (
                  <div key={d.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`day-${d.value}`}
                      checked={formData.selectedDays.includes(d.value)}
                      onCheckedChange={() => handleDayToggle(d.value)}
                    />
                    <Label
                      htmlFor={`day-${d.value}`}
                      className="font-normal text-sm cursor-pointer"
                    >
                      {d.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">
                Ca áp dụng <span className="text-red-500">*</span>
              </Label>
              <Label className="text-xs text-slate-600 mb-3 block">
                Chọn ca làm việc (từ dữ liệu chính)
              </Label>
              <div className="space-y-3 max-h-48 overflow-y-auto">
                {shifts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Chưa có ca làm việc. Thêm ca tại mục Ca làm việc trước.
                  </p>
                ) : (
                  shifts.map((shift) => (
                    <div key={shift.id} className="flex items-center gap-3">
                      <Checkbox
                        id={`shift-${shift.id}`}
                        checked={formData.selectedShifts.includes(shift.id)}
                        onCheckedChange={() => handleShiftToggle(shift.id)}
                      />
                      <Label
                        htmlFor={`shift-${shift.id}`}
                        className="font-normal text-sm cursor-pointer"
                      >
                        {shift.code} — {shift.name} ({shift.startTime}-
                        {shift.endTime})
                      </Label>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Ngày hiệu lực <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={formData.effectiveFrom}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      effectiveFrom: e.target.value,
                    }))
                  }
                  className="mt-2"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Ngày hết hạn <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={formData.effectiveTo}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      effectiveTo: e.target.value,
                    }))
                  }
                  className="mt-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-6">
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Hủy Bỏ
              </Button>
              <Button
                variant="outline"
                onClick={handleReset}
                className="text-amber-600"
                disabled={saving}
              >
                Đặt lại
              </Button>
              <Button
                onClick={() => void handleSubmit()}
                className="bg-blue-600 hover:bg-blue-700"
                disabled={saving}
              >
                Lưu
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingItem?.name || ""}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  )
}
