"use client"

import { useState } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "lucide-react"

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

const initialSchedules: WorkSchedule[] = [
  { id: "1", code: "LC001", name: "Lịch 3 ca liên tục", shifts: ["morning", "afternoon", "night"], workDays: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], effectiveFrom: "2025-01-01", effectiveTo: "2025-12-31", status: "active" },
  { id: "2", code: "LC002", name: "Lịch 2 ca", shifts: ["morning", "afternoon"], workDays: ["T2", "T3", "T4", "T5", "T6", "T7"], effectiveFrom: "2025-01-01", effectiveTo: "2025-12-31", status: "active" },
  { id: "3", code: "LC003", name: "Lịch hành chính", shifts: ["admin"], workDays: ["T2", "T3", "T4", "T5", "T6"], effectiveFrom: "2025-01-01", effectiveTo: "2025-12-31", status: "active" },
  { id: "4", code: "LC004", name: "Lịch cuối tuần", shifts: ["morning", "afternoon"], workDays: ["T7", "CN"], effectiveFrom: "2025-01-01", effectiveTo: "2025-12-31", status: "inactive" },
]

const columns: Column<WorkSchedule>[] = [
  {
    key: "code",
    header: "MÃ LỊCH",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  {
    key: "name",
    header: "TÊN LỊCH LÀM VIỆC",
  },
  {
    key: "shifts",
    header: "CÁC CA",
    render: (item) => {
      const shiftNames = item.shifts.map(id => WORK_SHIFTS.find(s => s.id === id)?.label.split('(')[0].trim()).join(", ")
      return shiftNames
    },
  },
  {
    key: "workDays",
    header: "NGÀY LÀM VIỆC",
    render: (item) => item.workDays.join(", "),
  },
  {
    key: "effectiveFrom",
    header: "TỪ NGÀY",
  },
  {
    key: "effectiveTo",
    header: "ĐẾN NGÀY",
  },
]

export default function WorkSchedulesPage() {
  const [schedules, setSchedules] = useState<WorkSchedule[]>(initialSchedules)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WorkSchedule | null>(null)
  const [deletingItem, setDeletingItem] = useState<WorkSchedule | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    selectedDays: [] as string[],
    selectedShifts: [] as string[],
    effectiveFrom: "",
    effectiveTo: "",
    status: "active" as "active" | "inactive",
  })

  const handleAdd = () => {
    setEditingItem(null)
    setFormData({
      code: "",
      name: "",
      selectedDays: [],
      selectedShifts: [],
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
      selectedDays: item.workDays,
      selectedShifts: item.shifts,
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

  const handleDayToggle = (day: string) => {
    setFormData(prev => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(day)
        ? prev.selectedDays.filter(d => d !== day)
        : [...prev.selectedDays, day],
    }))
  }

  const handleShiftToggle = (shift: string) => {
    setFormData(prev => ({
      ...prev,
      selectedShifts: prev.selectedShifts.includes(shift)
        ? prev.selectedShifts.filter(s => s !== shift)
        : [...prev.selectedShifts, shift],
    }))
  }

  const handleSubmit = () => {
    if (!formData.code || !formData.name || formData.selectedDays.length === 0 || formData.selectedShifts.length === 0 || !formData.effectiveFrom || !formData.effectiveTo) {
      alert("Vui lòng điền đầy đủ thông tin")
      return
    }

    if (editingItem) {
      setSchedules(prev => prev.map(item => 
        item.id === editingItem.id 
          ? {
              ...item,
              code: formData.code,
              name: formData.name,
              shifts: formData.selectedShifts,
              workDays: formData.selectedDays,
              effectiveFrom: formData.effectiveFrom,
              effectiveTo: formData.effectiveTo,
              status: formData.status,
            }
          : item
      ))
    } else {
      const newItem: WorkSchedule = {
        id: `sched-${Date.now()}`,
        code: formData.code,
        name: formData.name,
        shifts: formData.selectedShifts,
        workDays: formData.selectedDays,
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo,
        status: formData.status,
      }
      setSchedules(prev => [...prev, newItem])
    }
    setFormOpen(false)
  }

  const handleReset = () => {
    setFormData({
      code: editingItem?.code || "",
      name: editingItem?.name || "",
      selectedDays: editingItem?.workDays || [],
      selectedShifts: editingItem?.shifts || [],
      effectiveFrom: editingItem?.effectiveFrom || "",
      effectiveTo: editingItem?.effectiveTo || "",
      status: editingItem?.status || "active",
    })
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      setSchedules(prev => prev.filter(item => item.id !== deletingItem.id))
    }
  }

  return (
    <AppLayout>
      <MasterDataLayout
        title="Lịch làm việc"
        description="Quản lý danh mục lịch làm việc cho các khu vực sản xuất trong hệ thống MES"
        icon={Calendar}
        iconColor="bg-chart-2/15 text-chart-2"
        totalRecords={schedules.length}
      >
        <DataTable
          columns={columns}
          data={schedules}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã lịch..."
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          exportFileName="lich_lam_viec"
          displayKey="name"
          secondaryKey="code"
        />
      </MasterDataLayout>

      {/* Custom Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thêm mới: Lịch làm việc</DialogTitle>
            <DialogDescription>Nhập thông tin để thêm bản ghi mới</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Mã Lịch */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground">Mã lịch <span className="text-red-500">*</span></Label>
              <Input
                placeholder="VD: LC001"
                value={formData.code}
                onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                className="mt-2"
              />
            </div>

            {/* Tên Lịch */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground">Tên lịch làm việc <span className="text-red-500">*</span></Label>
              <Input
                placeholder="VD: Lịch 3 ca liên tục"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="mt-2"
              />
            </div>

            {/* Ngày Áp Dụng */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">Ngày áp dụng <span className="text-red-500">*</span></Label>
              <Label className="text-xs text-slate-600 mb-3 block">Chọn ngày làm việc trong tuần</Label>
              <div className="flex gap-2 flex-wrap">
                {WORK_DAYS.map(day => (
                  <button
                    key={day.id}
                    onClick={() => handleDayToggle(day.id)}
                    className={`px-3 py-2 rounded-lg border-2 font-medium text-sm transition-colors ${
                      formData.selectedDays.includes(day.id)
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ca Áp Dụng */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wide text-foreground mb-3 block">Ca áp dụng <span className="text-red-500">*</span></Label>
              <Label className="text-xs text-slate-600 mb-3 block">Chọn ca làm việc</Label>
              <div className="space-y-3">
                {WORK_SHIFTS.map(shift => (
                  <div key={shift.id} className="flex items-center gap-3">
                    <Checkbox
                      id={shift.id}
                      checked={formData.selectedShifts.includes(shift.id)}
                      onCheckedChange={() => handleShiftToggle(shift.id)}
                    />
                    <Label htmlFor={shift.id} className="font-normal text-sm cursor-pointer">{shift.label}</Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">Ngày hiệu lực <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={formData.effectiveFrom}
                  onChange={(e) => setFormData(prev => ({ ...prev, effectiveFrom: e.target.value }))}
                  className="mt-2"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wide text-foreground">Ngày hết hạn <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={formData.effectiveTo}
                  onChange={(e) => setFormData(prev => ({ ...prev, effectiveTo: e.target.value }))}
                  className="mt-2"
                />
              </div>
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
        </DialogContent>
      </Dialog>

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingItem?.name || ""}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  )
}
