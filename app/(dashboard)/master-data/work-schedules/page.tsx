"use client"

import { useState, useEffect } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { productionApi } from "@/lib/api/production.api"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"
import type { WorkSchedule } from "@/lib/types"

interface UIWorkSchedule extends WorkSchedule {
  id: string
  _id?: string
}


const WORK_DAYS = [
  { id: "T2", label: "T2" },
  { id: "T3", label: "T3" },
  { id: "T4", label: "T4" },
  { id: "T5", label: "T5" },
  { id: "T6", label: "T6" },
  { id: "T7", label: "T7" },
  { id: "CN", label: "CN" },
]

const columns: Column<UIWorkSchedule>[] = [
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
      // Hiển thị danh sách shiftCode đã lưu trong lịch
      return item.shifts?.join(", ") || "—"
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
  const [schedules, setSchedules] = useState<UIWorkSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [availableShifts, setAvailableShifts] = useState<Array<{ _id: string; shiftCode: string; shiftName: string; startTime: string; endTime: string }>>([])
  const [shiftsLoading, setShiftsLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<UIWorkSchedule | null>(null)
  const [deletingItem, setDeletingItem] = useState<UIWorkSchedule | null>(null)

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    selectedDays: [] as string[],
    selectedShifts: [] as string[],
    effectiveFrom: "",
    effectiveTo: "",
    status: "active" as "active" | "inactive",
  })

  const fetchSchedules = async () => {
    setLoading(true)
    try {
      const data = await productionApi.getSchedules()
      if (Array.isArray(data)) {
        setSchedules(data.map((item: any) => ({ ...item, id: item._id || item.id })))
      }
    } catch (e: any) {
      toast.error("Lỗi khi tải lịch làm việc: " + e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSchedules()
    // Fetch ca làm việc từ API
    const loadShifts = async () => {
      setShiftsLoading(true)
      try {
        const data = await productionApi.getShifts()
        if (Array.isArray(data)) {
          setAvailableShifts(data.map((s: any) => ({
            _id: s._id || s.id,
            shiftCode: s.shiftCode,
            shiftName: s.shiftName,
            startTime: s.startTime,
            endTime: s.endTime,
          })))
        }
      } catch (e) {
        // silent - không block UI nếu fetch ca thất bại
      } finally {
        setShiftsLoading(false)
      }
    }
    loadShifts()
  }, [])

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

  const handleEdit = (item: UIWorkSchedule) => {
    setEditingItem(item)
    setFormData({
      code: item.code,
      name: item.name,
      selectedDays: item.workDays || [],
      selectedShifts: item.shifts || [],
      effectiveFrom: item.effectiveFrom || "",
      effectiveTo: item.effectiveTo || "",
      status: item.status,
    })
    setFormOpen(true)
  }

  const handleDelete = (item: UIWorkSchedule) => {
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

  const handleSubmit = async () => {
    if (!formData.code || !formData.name || formData.selectedDays.length === 0 || formData.selectedShifts.length === 0 || !formData.effectiveFrom || !formData.effectiveTo) {
      toast.error("Vui lòng điền đầy đủ thông tin")
      return
    }

    try {
      const payload = {
        code: formData.code,
        name: formData.name,
        shifts: formData.selectedShifts,
        workDays: formData.selectedDays,
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo,
        status: formData.status,
      }

      if (editingItem && editingItem._id) {
        await productionApi.updateSchedule(editingItem._id, payload)
        toast.success("Cập nhật lịch làm việc thành công")
      } else {
        await productionApi.createSchedule(payload)
        toast.success("Tạo lịch làm việc thành công")
      }
      fetchSchedules()
      setFormOpen(false)
    } catch (e: any) {
      console.error(e)
      toast.error("Có lỗi xảy ra.")
    }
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
    if (!deletingItem || !deletingItem._id) return
    try {
      await productionApi.deleteSchedule(deletingItem._id)
      toast.success("Xóa lịch làm việc thành công")
      fetchSchedules()
      setDeleteOpen(false)
    } catch (e: any) {
      console.error(e)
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
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải biểu mẫu lịch làm việc...</span>
          </div>
        ) : (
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
        )}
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
                {shiftsLoading ? (
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tải danh sách ca...
                  </div>
                ) : availableShifts.length === 0 ? (
                  <p className="text-sm text-slate-400 italic">Chưa có ca làm việc nào. Vui lòng thêm ca ở trang "Ca làm việc" trước.</p>
                ) : (
                  availableShifts.map(shift => (
                    <div key={shift._id} className="flex items-center gap-3">
                      <Checkbox
                        id={shift._id}
                        checked={formData.selectedShifts.includes(shift.shiftCode)}
                        onCheckedChange={() => handleShiftToggle(shift.shiftCode)}
                      />
                      <Label htmlFor={shift._id} className="font-normal text-sm cursor-pointer">
                        <span className="font-medium text-slate-700">{shift.shiftCode}</span>
                        <span className="text-slate-500 ml-1">– {shift.shiftName}</span>
                        <span className="text-slate-400 ml-1 text-xs">({shift.startTime} – {shift.endTime})</span>
                      </Label>
                    </div>
                  ))
                )}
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
