"use client"

import { useState } from "react"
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
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "lucide-react"
import { cn } from "@/lib/utils"

interface WorkSchedule {
  id: string
  code: string
  name: string
  shifts: string[]
  workDays: string[]
  effectiveFrom: string
  effectiveTo: string
  status: "active" | "inactive"
}

const WORK_SHIFTS = [
  { id: "morning", label: "CA SÁNG (06:00-14:00)" },
  { id: "afternoon", label: "CA CHIỀU (14:00-22:00)" },
  { id: "night", label: "CA ĐÊM (22:00-06:00)" },
  { id: "admin", label: "CA HÀNH CHÍNH (08:00-17:30)" },
]

const WORK_DAYS = [
  { id: "T2", label: "T2" },
  { id: "T3", label: "T3" },
  { id: "T4", label: "T4" },
  { id: "T5", label: "T5" },
  { id: "T6", label: "T6" },
  { id: "T7", label: "T7" },
  { id: "CN", label: "CN" },
]

const columns: Column<WorkSchedule>[] = [
  {
    key: "code",
    header: "MÃ LỊCH",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  { key: "name", header: "TÊN LỊCH" },
  {
    key: "shifts",
    header: "CA ÁP DỤNG",
    render: (item) => (
      <div className="flex flex-wrap gap-1">
        {item.shifts.map((s) => (
          <span
            key={s}
            className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs text-slate-700"
          >
            {s}
          </span>
        ))}
      </div>
    ),
  },
  {
    key: "workDays",
    header: "NGÀY LÀM",
    render: (item) => <span className="text-slate-700">{item.workDays.join(", ")}</span>,
  },
  { key: "effectiveFrom", header: "HIỆU LỰC TỪ" },
  { key: "effectiveTo", header: "HIỆU LỰC ĐẾN" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const initialSchedules: WorkSchedule[] = [
  {
    id: "ws-1",
    code: "LV001",
    name: "Lịch làm việc chuẩn",
    shifts: ["morning", "afternoon"],
    workDays: ["T2", "T3", "T4", "T5", "T6"],
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-12-31",
    status: "active",
  },
]

export default function WorkSchedulesPage() {
  const [items, setItems] = useState<WorkSchedule[]>(initialSchedules)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WorkSchedule | null>(null)
  const [deletingItem, setDeletingItem] = useState<WorkSchedule | null>(null)

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    selectedShifts: [] as string[],
    selectedDays: [] as string[],
    effectiveFrom: "",
    effectiveTo: "",
    status: "active" as "active" | "inactive",
  })

  const handleAdd = () => {
    setEditingItem(null)
    setFormData({
      code: `LV${String(items.length + 1).padStart(3, "0")}`,
      name: "",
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
      selectedShifts: item.shifts,
      selectedDays: item.workDays,
      effectiveFrom: item.effectiveFrom,
      effectiveTo: item.effectiveTo,
      status: item.status,
    })
    setFormOpen(true)
  }

  const handleDelete = (item: WorkSchedule) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) setItems((prev) => prev.filter((x) => x.id !== deletingItem.id))
  }

  const handleShiftToggle = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedShifts: prev.selectedShifts.includes(id)
        ? prev.selectedShifts.filter((x) => x !== id)
        : [...prev.selectedShifts, id],
    }))
  }

  const handleDayToggle = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(id)
        ? prev.selectedDays.filter((x) => x !== id)
        : [...prev.selectedDays, id],
    }))
  }

  const handleReset = () => {
    if (editingItem) {
      handleEdit(editingItem)
    } else {
      handleAdd()
    }
  }

  const handleSubmit = () => {
    const payload: WorkSchedule = {
      id: editingItem?.id ?? `ws-${Date.now()}`,
      code: formData.code,
      name: formData.name,
      shifts: formData.selectedShifts,
      workDays: formData.selectedDays,
      effectiveFrom: formData.effectiveFrom,
      effectiveTo: formData.effectiveTo,
      status: formData.status,
    }

    if (editingItem) {
      setItems((prev) => prev.map((x) => (x.id === editingItem.id ? payload : x)))
    } else {
      setItems((prev) => [...prev, payload])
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
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          exportFileName="lich_lam_viec"
          displayKey="name"
          secondaryKey="code"
        />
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
            {/* Row 1 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Mã lịch <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.code}
                  onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value }))}
                  className="mt-2"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Tên lịch <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  className="mt-2"
                />
              </div>
            </div>

            {/* Work days */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">
                Ngày làm việc <span className="text-red-500">*</span>
              </Label>
              <div className="flex flex-wrap gap-3">
                {WORK_DAYS.map((d) => (
                  <div key={d.id} className="flex items-center gap-2">
                    <Checkbox
                      id={d.id}
                      checked={formData.selectedDays.includes(d.id)}
                      onCheckedChange={() => handleDayToggle(d.id)}
                    />
                    <Label htmlFor={d.id} className="font-normal text-sm cursor-pointer">
                      {d.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Shifts */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">
                Ca áp dụng <span className="text-red-500">*</span>
              </Label>
              <Label className="text-xs text-slate-600 mb-3 block">Chọn ca làm việc</Label>
              <div className="space-y-3">
                {WORK_SHIFTS.map((shift) => (
                  <div key={shift.id} className="flex items-center gap-3">
                    <Checkbox
                      id={shift.id}
                      checked={formData.selectedShifts.includes(shift.id)}
                      onCheckedChange={() => handleShiftToggle(shift.id)}
                    />
                    <Label htmlFor={shift.id} className="font-normal text-sm cursor-pointer">
                      {shift.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Ngày hiệu lực <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={formData.effectiveFrom}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, effectiveFrom: e.target.value }))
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
                    setFormData((prev) => ({ ...prev, effectiveTo: e.target.value }))
                  }
                  className="mt-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-6">
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Hủy Bỏ
              </Button>
              <Button variant="outline" onClick={handleReset} className="text-amber-600">
                Đặt lại
              </Button>
              <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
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
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}

