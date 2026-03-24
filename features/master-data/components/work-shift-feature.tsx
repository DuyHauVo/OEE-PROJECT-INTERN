"use client"

import { useState, useCallback, useEffect } from "react"
import { MasterDataLayout } from "@/components/layout/master-data-layout"
import { DeleteDialog } from "@/components/shared/delete-dialog"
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
import { cn } from "@/lib/utils"

export interface UIWorkShift extends WorkShift {
  id: string
  _id?: string
}

function nextId() {
  return `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function emptyBreak(): BreakTime {
  return { _id: nextId(), startTime: "", endTime: "" }
}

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

  const [form, setForm] = useState<Omit<UIWorkShift, "id" | "_id">>(initial ? { ...initial } : blank)

  useEffect(() => {
    if (open) setForm(initial ? { ...initial } : blank)
  }, [open, initial, nextCode])

  const handleReset = () => setForm(initial ? { ...initial } : blank)

  const setField = <K extends keyof Omit<UIWorkShift, "id" | "_id">>(key: K, value: Omit<UIWorkShift, "id" | "_id">[K]) =>
    setForm((f: any) => ({ ...f, [key]: value }))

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[620px] p-0 gap-0">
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

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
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

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Thời gian ca làm việc
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground"> Giờ bắt đầu <span className="text-destructive">*</span></Label>
                <Input type="time" value={form.startTime} onChange={e => setField("startTime", e.target.value)} className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground"> Giờ kết thúc <span className="text-destructive">*</span></Label>
                <Input type="time" value={form.endTime} onChange={e => setField("endTime", e.target.value)} className="h-10" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Thời gian nghỉ trong ca</p>
            <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
              {form.breakTime.map((bt: any) => (
                <div key={bt._id} className="flex items-center gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Từ giờ</Label>
                    <Input type="time" value={bt.startTime} onChange={e => updateBreak(bt._id, "startTime", e.target.value)} className="h-9 bg-card border-border" />
                  </div>
                  <span className="mt-5 text-muted-foreground/50 shrink-0">→</span>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Đến giờ</Label>
                    <Input type="time" value={bt.endTime} onChange={e => updateBreak(bt._id, "endTime", e.target.value)} className="h-9 bg-card border-border" />
                  </div>
                  <Button variant="ghost" size="icon" className="mt-5 h-9 w-9 shrink-0" onClick={() => removeBreak(bt._id)} disabled={form.breakTime.length === 1}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addBreak} className="mt-1 border-dashed gap-1.5"><Plus className="h-3.5 w-3.5" />Thêm thời gian nghỉ</Button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-slate-50">
          <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1" />Hủy Bỏ</Button>
          <Button variant="outline" onClick={handleReset} className="text-amber-600 border-amber-400"><RotateCcw className="h-4 w-4 mr-1" />Đặt lại</Button>
          <Button onClick={handleSubmit}><Save className="h-4 w-4 mr-1" />Lưu</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function WorkShiftFeature() {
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
        setShifts(data.map((item: any) => ({ ...item, id: item._id || item.id })) as UIWorkShift[])
      }
    } catch (e: any) {
      toast.error("Lỗi tải danh sách ca: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchShifts()
  }, [fetchShifts])

  const nextCode = `CA${String(shifts.length + 1).padStart(3, "0")}`
  const filtered = shifts.filter(s => s.shiftName?.toLowerCase().includes(search.toLowerCase()) || s.shiftCode?.toLowerCase().includes(search.toLowerCase()))

  const handleAdd = () => { setEditingItem(null); setDialogOpen(true) }
  const handleEdit = (item: UIWorkShift) => { setEditingItem(item); setDialogOpen(true) }
  const handleDelete = (item: UIWorkShift) => { setDeletingItem(item); setDeleteOpen(true) }

  const handleSubmit = async (data: any) => {
    const cleanedData = {
      ...data,
      breakTime: data.breakTime.map((bt: any) => {
        if (bt._id && bt._id.startsWith('bt-')) {
          const { _id, ...rest } = bt;
          return rest;
        }
        return bt;
      })
    };
    try {
      if (editingItem && editingItem._id) {
        await productionApi.updateShift(editingItem._id, cleanedData)
        toast.success("Cập nhật thành công")
      } else {
        await productionApi.createShift(cleanedData)
        toast.success("Tạo mới thành công")
      }
      fetchShifts()
    } catch (e: any) {
      toast.error("Lỗi lưu dữ liệu")
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem || !deletingItem._id) return
    try {
      await productionApi.deleteShift(deletingItem._id)
      toast.success("Xóa thành công")
      fetchShifts()
      setDeleteOpen(false)
    } catch (e: any) {}
  }

  return (
    <>
      <MasterDataLayout title="Ca làm việc" description="Quản lý ca làm việc" icon={Clock} iconColor="bg-chart-4/15 text-chart-4" totalRecords={shifts.length}>
        <div className="flex items-center justify-between gap-3 mb-4">
          <Input placeholder="Tìm kiếm ca..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs h-9" />
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9"><Upload className="h-4 w-4 mr-2" />Nhập File</Button>
            <Button variant="outline" size="sm" className="h-9"><Download className="h-4 w-4 mr-2" />Xuất File</Button>
            <Button onClick={handleAdd} className="h-9 gap-1.5"><Plus className="h-4 w-4" />Thêm Mới</Button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu...</span>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 font-bold uppercase tracking-widest text-[10px] text-muted-foreground">
                  <th className="px-4 py-3 text-left w-8">#</th>
                  <th className="px-4 py-3 text-left">Mã ca</th>
                  <th className="px-4 py-3 text-left">Tên ca</th>
                  <th className="px-4 py-3 text-left">Bắt đầu</th>
                  <th className="px-4 py-3 text-left">Kết thúc</th>
                  <th className="px-4 py-3 text-left">Nghỉ</th>
                  <th className="px-4 py-3 text-left">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map(shift => (
                  <tr key={shift.id} className="hover:bg-accent/5">
                    <td className="px-4 py-3"><input type="checkbox" className="rounded" /></td>
                    <td className="px-4 py-3 font-mono font-bold text-primary">{shift.shiftCode}</td>
                    <td className="px-4 py-3">{shift.shiftName}</td>
                    <td className="px-4 py-3">{shift.startTime}</td>
                    <td className="px-4 py-3">{shift.endTime}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {shift.breakTime?.map((bt: any, i: number) => (
                          <Badge key={i} variant="secondary" className="text-[10px] font-bold">{bt.startTime} – {bt.endTime}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(shift)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(shift)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MasterDataLayout>

      <ShiftDialog open={dialogOpen} onOpenChange={setDialogOpen} initial={editingItem} onSubmit={handleSubmit} nextCode={nextCode} />
      <DeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} title={deletingItem?.shiftName || ""} onConfirm={handleConfirmDelete} />
    </>
  )
}
