"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Pause, Play, Plus, Save, Square } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { OEEMetricsCard } from "./oee-metrics-card"
import type { ProductionAssignment } from "@/lib/types"

type NgEntry = { id: string; time: string; quantity: number; reason: string }
type StoppageEntry = { id: string; time: string; interval: string; reason: string }
type InitialDialogData = {
  cumulativeQuantity: number
  ngQuantity: number
  ngEntries: NgEntry[]
  stoppageEntries: StoppageEntry[]
  logStatus?: "IN_PROGRESS" | "PAUSED" | "COMPLETED"
}

export interface ProductionUpdateDialogPayload {
  cumulativeQuantity: number
  ngQuantity: number
  ngEntries: NgEntry[]
  stoppageEntries: StoppageEntry[]
  metrics: { availability: number; performance: number; quality: number; oee: number }
}

interface ProductionUpdateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedTask: ProductionAssignment | null
  ngReasons: Array<{ id: string; code?: string; name: string }>
  stoppageReasons: Array<{ id: string; code?: string; name: string }>
  onSave: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  onComplete: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  onPause?: () => Promise<void> | void
  onResume?: () => Promise<void> | void
  readOnly?: boolean
  initialData?: InitialDialogData
}

const iotStoppageIntervals = ["06:12 – 06:28", "07:45 – 07:52", "09:03 – 09:34"]

const formatTime = (seconds: number) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

export function ProductionUpdateDialog({
  open,
  onOpenChange,
  selectedTask,
  ngReasons,
  stoppageReasons,
  onSave,
  onComplete,
  onPause,
  onResume,
  readOnly = false,
  initialData,
}: ProductionUpdateDialogProps) {
  const [isHydrated, setIsHydrated] = useState(false)
  const [runningTime, setRunningTime] = useState(0)
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null)
  const [totalWaitTime, setTotalWaitTime] = useState(0)
  const [updateForm, setUpdateForm] = useState({
    cumulativeQuantity: 0,
    ngQuantity: 0,
    stoppageInterval: "",
    stoppageReason: "",
  })
  const [ngEntries, setNgEntries] = useState<NgEntry[]>([])
  const [stoppageEntries, setStoppageEntries] = useState<StoppageEntry[]>([])
  const [ngEntryForm, setNgEntryForm] = useState({ quantity: "", reason: "" })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setRunningTime(0)
    const shouldPause = initialData?.logStatus === "PAUSED"
    setIsRunning(!shouldPause)
    setIsPaused(shouldPause)
    setPauseStartTime(shouldPause ? Date.now() : null)
    setTotalWaitTime(0)
    setUpdateForm({
      cumulativeQuantity: initialData?.cumulativeQuantity ?? 0,
      ngQuantity: initialData?.ngQuantity ?? 0,
      stoppageInterval: "",
      stoppageReason: "",
    })
    setNgEntries(initialData?.ngEntries ?? [])
    setStoppageEntries(initialData?.stoppageEntries ?? [])
    setNgEntryForm({ quantity: "", reason: "" })
  }, [open, selectedTask?.id, initialData])

  useEffect(() => {
    if (!isRunning || isPaused) return
    const interval = setInterval(() => setRunningTime((prev) => prev + 1), 1000)
    return () => clearInterval(interval)
  }, [isRunning, isPaused])

  const currentWaitTime = useMemo(() => {
    if (!isPaused || pauseStartTime === null) return totalWaitTime
    const currentPauseTime = Math.floor((Date.now() - pauseStartTime) / 1000)
    return totalWaitTime + currentPauseTime
  }, [isPaused, pauseStartTime, totalWaitTime])

  const oeeMetrics = useMemo(() => {
    const availabilityBase = Math.max(1, runningTime + currentWaitTime)
    const availability = (runningTime / availabilityBase) * 100
    const performance =
      selectedTask?.targetQuantity && selectedTask.targetQuantity > 0
        ? Math.min(100, (updateForm.cumulativeQuantity / selectedTask.targetQuantity) * 100)
        : 0
    const quality =
      updateForm.cumulativeQuantity > 0
        ? ((updateForm.cumulativeQuantity - updateForm.ngQuantity) / updateForm.cumulativeQuantity) * 100
        : 100
    const oee = (availability / 100) * (performance / 100) * (quality / 100) * 100
    return { availability, performance, quality, oee }
  }, [runningTime, currentWaitTime, updateForm.cumulativeQuantity, updateForm.ngQuantity, selectedTask?.targetQuantity])

  const payload = useMemo(
    () => ({
      cumulativeQuantity: updateForm.cumulativeQuantity,
      ngQuantity: updateForm.ngQuantity,
      ngEntries,
      stoppageEntries,
      metrics: oeeMetrics,
    }),
    [updateForm.cumulativeQuantity, updateForm.ngQuantity, ngEntries, stoppageEntries, oeeMetrics],
  )

  const handlePauseToggle = async () => {
    if (readOnly) return
    if (isPaused) {
      if (pauseStartTime) {
        const waitDuration = Math.floor((Date.now() - pauseStartTime) / 1000)
        setTotalWaitTime((prev) => prev + waitDuration)
      }
      await onResume?.()
      setPauseStartTime(null)
      setIsPaused(false)
      setIsRunning(true)
      return
    }
    await onPause?.()
    setPauseStartTime(Date.now())
    setIsPaused(true)
    setIsRunning(false)
  }

  const handleAddNgEntry = () => {
    if (readOnly) return
    const quantity = parseInt(ngEntryForm.quantity) || 0
    if (quantity <= 0) {
      toast.error("Số lượng NG phải lớn hơn 0")
      return
    }
    if (!ngEntryForm.reason) {
      toast.error("Vui lòng chọn nguyên nhân NG")
      return
    }
    const nextNg = updateForm.ngQuantity + quantity
    if (nextNg > updateForm.cumulativeQuantity) {
      toast.error("Tổng NG không được lớn hơn sản lượng cộng dồn")
      return
    }
    setNgEntries((prev) => [
      ...prev,
      { id: `ng-${Date.now()}`, time: new Date().toLocaleTimeString("vi-VN"), quantity, reason: ngEntryForm.reason },
    ])
    setUpdateForm((f) => ({ ...f, ngQuantity: nextNg }))
    setNgEntryForm({ quantity: "", reason: "" })
  }

  const handleAddStoppageEntry = () => {
    if (readOnly) return
    if (!updateForm.stoppageInterval || !updateForm.stoppageReason) {
      toast.error("Vui lòng chọn khoảng dừng và nguyên nhân")
      return
    }
    setStoppageEntries((prev) => [
      ...prev,
      {
        id: `stop-${Date.now()}`,
        time: new Date().toLocaleTimeString("vi-VN"),
        interval: updateForm.stoppageInterval,
        reason: updateForm.stoppageReason,
      },
    ])
    setUpdateForm((f) => ({ ...f, stoppageInterval: "", stoppageReason: "" }))
  }

  const handleSaveClick = async () => {
    if (readOnly) return
    try {
      setIsSubmitting(true)
      await onSave(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCompleteClick = async () => {
    if (readOnly) return
    try {
      setIsSubmitting(true)
      await onComplete(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!selectedTask) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl max-h-[95vh] overflow-y-auto p-0">
        <DialogHeader className="bg-slate-800 text-white px-6 py-3 sticky top-0 z-10">
          <div className="flex items-center gap-4 w-full justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => onOpenChange(false)} className="text-slate-300 hover:text-white flex items-center gap-1 text-sm">
                <ArrowLeft className="h-4 w-4" />
                Chọn Nhiệm Vụ SX
              </button>
              <span className="text-slate-400">/</span>
              <DialogTitle className="font-medium text-white m-0">Cập Nhật Sản Xuất</DialogTitle>
            </div>
            <Badge className="bg-blue-600 text-white font-mono">{selectedTask.jobId}</Badge>
          </div>
          <DialogDescription className="text-slate-400 mt-2">
            Cập nhật tiến độ sản xuất, số lượng lỗi, và nguyên nhân dừng máy
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className={cn("gap-1", isPaused ? "border-amber-400 bg-amber-50 text-amber-700" : "border-green-400 bg-green-50 text-green-700")}>
              <span className={cn("w-2 h-2 rounded-full", isPaused ? "bg-amber-500" : "bg-green-500 animate-pulse")} />
              {isPaused ? "Tạm dừng" : "Đang gia công"}
            </Badge>
            <Badge variant="outline" className="font-mono">{formatTime(runningTime)}</Badge>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div><Label className="text-xs text-slate-500">Mã thiết bị</Label><Input value={selectedTask.equipmentName} readOnly className="mt-1 bg-slate-700 text-white border-slate-600" /></div>
            <div><Label className="text-xs text-slate-500">Mã nhiệm vụ</Label><Input value={selectedTask.jobId} readOnly className="mt-1 bg-blue-600 text-white border-blue-500" /></div>
            <div><Label className="text-xs text-slate-500">Mã sản phẩm</Label><Input value={selectedTask.productCode} readOnly className="mt-1 bg-slate-700 text-white border-slate-600" /></div>
            <div><Label className="text-xs text-slate-500">Sản lượng mục tiêu</Label><Input value={selectedTask.targetQuantity} readOnly className="mt-1 bg-slate-100" /></div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div><Label className="text-xs text-slate-500">Sản lượng cộng dồn</Label><Input type="number" value={updateForm.cumulativeQuantity} onChange={(e) => setUpdateForm((f) => ({ ...f, cumulativeQuantity: parseInt(e.target.value) || 0 }))} className="mt-1" readOnly={readOnly} /></div>
            <div><Label className="text-xs text-slate-500">SL chênh lệch</Label><Input readOnly className="mt-1 bg-slate-100" value={(selectedTask.targetQuantity || 0) - updateForm.cumulativeQuantity} /></div>
            <div><Label className="text-xs text-slate-500">TG chờ</Label><div className="mt-1 text-center py-2 rounded-md font-mono font-bold border bg-amber-100 text-amber-700 border-amber-300">{formatTime(currentWaitTime)}</div></div>
            <div><Label className="text-xs text-slate-500">Tổng TG chạy</Label><div className="mt-1 bg-green-600 text-white text-center py-2 rounded-md font-mono font-bold">{formatTime(runningTime)}</div></div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <OEEMetricsCard label="OEE Tổng Thể" value={oeeMetrics.oee} unit="%" type="oee" target={85} />
            <OEEMetricsCard label="Tỷ Lệ Sẵn Sàng (A)" value={oeeMetrics.availability} unit="%" type="availability" target={85} />
            <OEEMetricsCard label="Hiệu Suất (P)" value={oeeMetrics.performance} unit="%" type="performance" target={90} />
            <OEEMetricsCard label="Chất Lượng (Q)" value={oeeMetrics.quality} unit="%" type="quality" target={98} />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="p-4">
              <h3 className="font-semibold text-center mb-4">Cập nhật NG</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><Label className="text-xs">Số lượng NG</Label><Input type="number" value={updateForm.ngQuantity} readOnly className="mt-1 bg-slate-100 font-semibold text-slate-900" /></div>
                <div><Label className="text-xs">Tỉ lệ NG (%)</Label><Input value={updateForm.cumulativeQuantity > 0 ? ((updateForm.ngQuantity / updateForm.cumulativeQuantity) * 100).toFixed(1) : "0.0"} readOnly className="mt-1 bg-slate-100 font-semibold text-slate-900" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><Label className="text-xs">Số lượng NG</Label><Input type="number" placeholder="Nhập số lượng" value={ngEntryForm.quantity} onChange={(e) => setNgEntryForm((f) => ({ ...f, quantity: e.target.value }))} className="mt-1" readOnly={readOnly} /></div>
                <div>
                  <Label className="text-xs">Nguyên nhân NG</Label>
                  {isHydrated ? (
                    <Select value={ngEntryForm.reason} onValueChange={(value) => setNgEntryForm((f) => ({ ...f, reason: value }))} disabled={readOnly}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Chọn nguyên nhân" /></SelectTrigger>
                      <SelectContent>{ngReasons.map((r) => <SelectItem key={r.id} value={r.name}>[{r.code || ""}] {r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input className="mt-1" placeholder="Chọn nguyên nhân" readOnly />
                  )}
                </div>
              </div>
              <div className="flex justify-end mb-4">
                <Button variant="outline" size="sm" className="gap-1" onClick={handleAddNgEntry} disabled={readOnly}><Plus className="h-4 w-4" />Thêm mới</Button>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">STT</th>
                      <th className="px-3 py-2 text-left">Thời gian</th>
                      <th className="px-3 py-2 text-left">Số lượng</th>
                      <th className="px-3 py-2 text-left">Nguyên nhân</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ngEntries.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                      </tr>
                    )}
                    {ngEntries.map((entry, idx) => (
                      <tr key={entry.id} className="border-t">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2">{entry.time}</td>
                        <td className="px-3 py-2">{entry.quantity}</td>
                        <td className="px-3 py-2">{entry.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold text-center mb-4">Nguyên nhân ngừng máy</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <Label className="text-xs">Khoảng dừng (IoT)</Label>
                  {isHydrated ? (
                    <Select value={updateForm.stoppageInterval} onValueChange={(value) => setUpdateForm((f) => ({ ...f, stoppageInterval: value }))} disabled={readOnly}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="-- Chọn khoảng dừng --" /></SelectTrigger>
                      <SelectContent>{iotStoppageIntervals.map((it) => <SelectItem key={it} value={it}>{it}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input className="mt-1" placeholder="-- Chọn khoảng dừng --" readOnly />
                  )}
                </div>
                <div>
                  <Label className="text-xs">Nguyên nhân</Label>
                  {isHydrated ? (
                    <Select value={updateForm.stoppageReason} onValueChange={(value) => setUpdateForm((f) => ({ ...f, stoppageReason: value }))} disabled={readOnly}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Chọn nguyên nhân" /></SelectTrigger>
                      <SelectContent>{stoppageReasons.map((r) => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input className="mt-1" placeholder="Chọn nguyên nhân" readOnly />
                  )}
                </div>
              </div>
              <div className="flex justify-end mb-4">
                <Button variant="outline" size="sm" className="gap-1" onClick={handleAddStoppageEntry} disabled={readOnly}><Plus className="h-4 w-4" />Thêm mới</Button>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">STT</th>
                      <th className="px-3 py-2 text-left">Thời gian khai báo</th>
                      <th className="px-3 py-2 text-left">Khoảng dừng</th>
                      <th className="px-3 py-2 text-left">Nguyên nhân</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stoppageEntries.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                      </tr>
                    )}
                    {stoppageEntries.map((entry, idx) => (
                      <tr key={entry.id} className="border-t">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2">{entry.time}</td>
                        <td className="px-3 py-2">{entry.interval}</td>
                        <td className="px-3 py-2">{entry.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2" onClick={() => void handlePauseToggle()} disabled={readOnly || isSubmitting}>
                {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {isPaused ? "Tiếp tục" : "Tạm dừng"}
              </Button>
            </div>
            {!readOnly ? (
              <div className="flex gap-2">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2" onClick={handleSaveClick} disabled={isSubmitting}>
                  <Save className="h-4 w-4" />
                  Lưu cập nhật
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 text-white gap-2" onClick={handleCompleteClick} disabled={isSubmitting}>
                  <Square className="h-4 w-4" />
                  Hoàn thành
                </Button>
              </div>
            ) : (
              <Badge variant="outline" className="text-slate-600 border-slate-300">
                Chế độ chỉ xem (nhiệm vụ đã hoàn thành)
              </Badge>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
