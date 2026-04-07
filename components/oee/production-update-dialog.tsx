"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, ArrowLeft, Loader2, Pause, Play, Plus, Save, Square, X } from "lucide-react"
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
import { useRealtimeAsset } from "@/features/realtime/hooks/useRealtimeAsset"
import { useRealtimeStore } from "@/features/realtime/store/realtimeStore"

type NgEntry = { id: string; time: string; quantity: number; reason: string }
type StoppageEntry = { id: string; time: string; interval: string; reason: string }
export type InitialDialogData = {
  cumulativeQuantity: number
  ngQuantity: number
  ngEntries: NgEntry[]
  stoppageEntries: StoppageEntry[]
  logStatus?: "IN_PROGRESS" | "PAUSED" | "COMPLETED"
  runTime?: number
  idleTime?: number
  stopTime?: number
}

export interface ProductionUpdateDialogPayload {
  cumulativeQuantity: number
  ngQuantity: number
  ngEntries: NgEntry[]
  stoppageEntries: StoppageEntry[]
  metrics: { availability: number; performance: number; quality: number; oee: number }
  isPaused: boolean
}

interface ProductionUpdateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedTask: ProductionAssignment | null
  ngReasons: Array<{ id: string; code?: string; name: string }>
  stoppageReasons: Array<{ id: string; code?: string; name: string }>
  onSave: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  onComplete: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  onPause?: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  onResume?: (payload: ProductionUpdateDialogPayload) => Promise<void> | void
  readOnly?: boolean
  initialData?: InitialDialogData
  /** True while production log is loading after dialog open (avoids flashing empty form). */
  isInitialDataLoading?: boolean
}

const iotStoppageIntervals = ["06:12 – 06:28", "07:45 – 07:52", "09:03 – 09:34"]

const clampInt = (value: unknown, fallback = 0) => {
  const n = typeof value === "number" ? value : parseInt(String(value ?? ""), 10)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.trunc(n))
}

const formatTime = (seconds: number) => {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

const calcProductionProgress = (cumulative: number, target: number) => {
  if (!target || target <= 0) return 0
  return Math.min(100, (cumulative / target) * 100)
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
  isInitialDataLoading = false,
}: ProductionUpdateDialogProps) {
  const [isHydrated, setIsHydrated] = useState(false)
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  const [isPaused, setIsPaused] = useState(false)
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
  const [isCumulativeDirty, setIsCumulativeDirty] = useState(false)
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false)
  const [completeForm, setCompleteForm] = useState({ actualQuantity: 0, ngQuantity: 0 })

  useEffect(() => {
    if (!open) return
    setIsCumulativeDirty(false)
    setCompleteConfirmOpen(false)
    const shouldPause = initialData?.logStatus === "PAUSED"
    setIsPaused(shouldPause)

    const equipmentId = selectedTask?.equipmentId ?? ""
    const ngQ = initialData?.ngQuantity ?? 0
    const apiCumulative = initialData?.cumulativeQuantity ?? 0
    const rtActive =
      Boolean(equipmentId && !readOnly && initialData?.logStatus !== "COMPLETED")
    const live = equipmentId ? useRealtimeStore.getState().assetData[equipmentId] : undefined
    let cumulativeQuantity = apiCumulative
    if (rtActive && live !== undefined) {
      const w = clampInt(live.cumulativeQty, 0)
      if (w >= ngQ) cumulativeQuantity = w
    }

    setUpdateForm({
      cumulativeQuantity,
      ngQuantity: ngQ,
      stoppageInterval: "",
      stoppageReason: "",
    })
    setNgEntries(initialData?.ngEntries ?? [])
    setStoppageEntries(initialData?.stoppageEntries ?? [])
    setNgEntryForm({ quantity: "", reason: "" })
    setCompleteForm({
      actualQuantity: cumulativeQuantity,
      ngQuantity: ngQ,
    })
  }, [open, selectedTask?.id, initialData, readOnly])

  const realtimeEnabled = Boolean(
    open && selectedTask?.equipmentId && !readOnly && initialData?.logStatus !== "COMPLETED",
  )
  const { data: realtimeData, jobCompleted } = useRealtimeAsset(
    realtimeEnabled ? selectedTask?.equipmentId : undefined,
  )

  const useLiveWsTelemetry = Boolean(realtimeEnabled && realtimeData !== undefined)

  const idleSeconds = readOnly
    ? (initialData?.idleTime ?? 0)
    : useLiveWsTelemetry
      ? (realtimeData!.idleTimeSec ?? 0)
      : (initialData?.idleTime ?? 0)
  const runSeconds = readOnly
    ? (initialData?.runTime ?? 0)
    : useLiveWsTelemetry
      ? (realtimeData!.runTimeSec ?? 0)
      : (initialData?.runTime ?? 0)
  const stopSeconds = readOnly
    ? (initialData?.stopTime ?? 0)
    : useLiveWsTelemetry
      ? (realtimeData!.stopTimeSec ?? 0)
      : (initialData?.stopTime ?? 0)

  const oeeMetrics = useMemo(() => {
    const availabilityBase = Math.max(1, runSeconds + idleSeconds)
    const availability = (runSeconds / availabilityBase) * 100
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
  }, [runSeconds, idleSeconds, updateForm.cumulativeQuantity, updateForm.ngQuantity, selectedTask?.targetQuantity])

  const differenceQuantity = useMemo(
    () => Math.max(0, (selectedTask?.targetQuantity || 0) - (updateForm.cumulativeQuantity || 0)),
    [selectedTask?.targetQuantity, updateForm.cumulativeQuantity],
  )

  const progressPercent = useMemo(
    () => calcProductionProgress(updateForm.cumulativeQuantity || 0, selectedTask?.targetQuantity || 0),
    [updateForm.cumulativeQuantity, selectedTask?.targetQuantity],
  )

  const machineRealtimeStatusLabel = useMemo(() => {
    const status = realtimeData?.machineStatus
    if (status === undefined || status === null || Number.isNaN(status)) return isPaused ? "Tạm dừng" : "—"
    if (status === 1) return "Đang chạy"
    if (status === 2) return "Chờ"
    if (status === 0) return "Dừng"
    return "Offline"
  }, [realtimeData?.machineStatus, isPaused])

  const payload = useMemo(
    () => ({
      cumulativeQuantity: updateForm.cumulativeQuantity,
      ngQuantity: updateForm.ngQuantity,
      ngEntries,
      stoppageEntries,
      metrics: oeeMetrics,
      isPaused,
    }),
    [updateForm.cumulativeQuantity, updateForm.ngQuantity, ngEntries, stoppageEntries, oeeMetrics, isPaused],
  )

  const handlePauseToggle = async () => {
    if (readOnly) return
    setIsPaused((p) => !p)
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

  const handleCumulativeChange = (raw: string) => {
    if (readOnly) return
    const next = clampInt(raw, 0)
    if (next < (updateForm.ngQuantity || 0)) {
      toast.error("Sản lượng cộng dồn không được nhỏ hơn tổng SL NG")
      return
    }
    setIsCumulativeDirty(true)
    setUpdateForm((f) => ({ ...f, cumulativeQuantity: next }))
  }

  useEffect(() => {
    if (!open) return
    if (readOnly) return
    if (isPaused) return
    if (isCumulativeDirty) return
    if (realtimeData === undefined) return
    const next = clampInt(realtimeData.cumulativeQty, 0)
    if (next < (updateForm.ngQuantity || 0)) return
    setUpdateForm((f) => (f.cumulativeQuantity === next ? f : { ...f, cumulativeQuantity: next }))
    setCompleteForm((f) => (f.actualQuantity === next ? f : { ...f, actualQuantity: next }))
  }, [open, readOnly, isPaused, isCumulativeDirty, realtimeData, updateForm.ngQuantity])

  useEffect(() => {
    if (!open) return
    if (!jobCompleted) return
    const oee = jobCompleted.oeePct
    toast.success(`Job completed${typeof oee === "number" ? ` • OEE ${oee.toFixed(2)}%` : ""}`)
    onOpenChange(false)
  }, [open, jobCompleted, onOpenChange])

  const handleRemoveNgEntry = (entryId: string) => {
    if (readOnly) return
    setNgEntries((prev) => {
      const entry = prev.find((e) => e.id === entryId)
      if (!entry) return prev
      setUpdateForm((f) => ({ ...f, ngQuantity: Math.max(0, (f.ngQuantity || 0) - (entry.quantity || 0)) }))
      return prev.filter((e) => e.id !== entryId)
    })
  }

  const handleRemoveStoppageEntry = (entryId: string) => {
    if (readOnly) return
    setStoppageEntries((prev) => prev.filter((e) => e.id !== entryId))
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

  const openCompleteConfirm = () => {
    if (readOnly) return
    setCompleteForm({
      actualQuantity: updateForm.cumulativeQuantity,
      ngQuantity: updateForm.ngQuantity,
    })
    setCompleteConfirmOpen(true)
  }

  const confirmComplete = async () => {
    if (readOnly) return
    const actualQuantity = clampInt(completeForm.actualQuantity, 0)
    const ngQuantity = clampInt(completeForm.ngQuantity, 0)
    if (ngQuantity >= actualQuantity) {
      toast.error("Số NG phải nhỏ hơn sản lượng thực tế")
      return
    }
    setUpdateForm((f) => ({ ...f, cumulativeQuantity: actualQuantity, ngQuantity }))
    try {
      setIsSubmitting(true)
      await onComplete({
        ...payload,
        cumulativeQuantity: actualQuantity,
        ngQuantity,
      })
      setCompleteConfirmOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!selectedTask) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[min(72rem,calc(100vw-1rem))] w-full max-h-[min(95vh,100dvh)] overflow-y-auto overflow-x-hidden p-0 gap-0 sm:rounded-lg">
        <DialogHeader className="bg-slate-800 text-white px-4 py-3 sm:px-6 sticky top-0 z-10 shrink-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="text-slate-300 hover:text-white flex items-center gap-1 text-xs sm:text-sm shrink-0"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Chọn Nhiệm Vụ SX
              </button>
              <span className="hidden sm:inline text-slate-400">/</span>
              <DialogTitle className="font-medium text-white m-0 text-base sm:text-lg leading-tight break-words">
                Cập Nhật Sản Xuất
              </DialogTitle>
            </div>
            <Badge className="bg-blue-600 text-white font-mono shrink-0 self-start max-w-full truncate">{selectedTask.jobId}</Badge>
          </div>
          <DialogDescription className="text-slate-400 mt-2 text-left text-xs sm:text-sm">
            Cập nhật tiến độ sản xuất, số lượng lỗi, và nguyên nhân dừng máy
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex-1 min-h-0">
          {isInitialDataLoading ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80">
              <Loader2 className="h-9 w-9 animate-spin text-slate-500" aria-label="Đang tải" />
            </div>
          ) : null}
          <div
            className={cn(
              "p-4 sm:p-6 space-y-4 sm:space-y-6 pb-6",
              isInitialDataLoading && "pointer-events-none opacity-40",
            )}
          >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="outline" className={cn("gap-1", isPaused ? "border-amber-400 bg-amber-50 text-amber-700" : "border-green-400 bg-green-50 text-green-700")}>
              <span className={cn("w-2 h-2 rounded-full", isPaused ? "bg-amber-500" : "bg-green-500 animate-pulse")} />
              {isPaused ? "Tạm dừng" : "Đang gia công"}
            </Badge>
            <Badge variant="outline" className="font-mono">{formatTime(runSeconds)}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div><Label className="text-xs text-slate-500">Mã thiết bị</Label><Input value={selectedTask.equipmentName} readOnly className="mt-1 bg-slate-700 text-white border-slate-600 min-h-11 text-base sm:text-sm" /></div>
            <div><Label className="text-xs text-slate-500">Mã nhiệm vụ</Label><Input value={selectedTask.jobId} readOnly className="mt-1 bg-blue-600 text-white border-blue-500 min-h-11 text-base sm:text-sm" /></div>
            <div><Label className="text-xs text-slate-500">Mã sản phẩm</Label><Input value={selectedTask.productCode} readOnly className="mt-1 bg-slate-700 text-white border-slate-600 min-h-11 text-base sm:text-sm" /></div>
            <div><Label className="text-xs text-slate-500">Sản lượng mục tiêu</Label><Input value={selectedTask.targetQuantity} readOnly className="mt-1 bg-slate-100 min-h-11 text-base sm:text-sm" /></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div><Label className="text-xs text-slate-500">Sản lượng cộng dồn</Label><Input type="number" value={updateForm.cumulativeQuantity} onChange={(e) => handleCumulativeChange(e.target.value)} className="mt-1" readOnly={readOnly} /></div>
            <div><Label className="text-xs text-slate-500">SL chênh lệch</Label><Input readOnly className="mt-1 bg-slate-100" value={differenceQuantity} /></div>
            <div><Label className="text-xs text-slate-500">TG chờ</Label><div className="mt-1 text-center py-2 rounded-md font-mono font-bold border bg-amber-100 text-amber-700 border-amber-300">{formatTime(idleSeconds)}</div></div>
            <div><Label className="text-xs text-slate-500">Tổng TG chạy</Label><div className="mt-1 bg-green-600 text-white text-center py-2 rounded-md font-mono font-bold">{formatTime(runSeconds)}</div></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <Label className="text-xs text-slate-500">Tổng SL NG</Label>
              <Input readOnly className="mt-1 bg-slate-100 font-semibold text-slate-900" value={updateForm.ngQuantity} />
            </div>
            <div>
              <Label className="text-xs text-slate-500">Tiến độ sản xuất</Label>
              <div className="mt-1 px-3 py-2 rounded-md border bg-slate-50">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>{progressPercent.toFixed(1)}%</span>
                  <span className="font-mono">{updateForm.cumulativeQuantity}/{selectedTask.targetQuantity}</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs text-slate-500">Trạng thái máy (realtime)</Label>
              <div className={cn("mt-1 text-center py-2 rounded-md font-semibold border", isPaused ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-green-50 text-green-700 border-green-300")}>
                {machineRealtimeStatusLabel}
              </div>
            </div>
            <div>
              <Label className="text-xs text-slate-500">Tổng thời gian lỗi</Label>
              <div className="mt-1 text-center py-2 rounded-md font-mono font-bold border bg-rose-50 text-rose-700 border-rose-300">
                {formatTime(stopSeconds)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <OEEMetricsCard label="OEE Tổng Thể" value={oeeMetrics.oee} unit="%" type="oee" target={85} />
            <OEEMetricsCard label="Tỷ Lệ Sẵn Sàng (A)" value={oeeMetrics.availability} unit="%" type="availability" target={85} />
            <OEEMetricsCard label="Hiệu Suất (P)" value={oeeMetrics.performance} unit="%" type="performance" target={90} />
            <OEEMetricsCard label="Chất Lượng (Q)" value={oeeMetrics.quality} unit="%" type="quality" target={98} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
            <Card className="p-3 sm:p-4 min-w-0 overflow-hidden">
              <h3 className="font-semibold text-center mb-4 text-sm sm:text-base">Cập nhật NG</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
                <div className="w-full">
                  <Label className="text-xs">Số lượng NG</Label>
                  <Input type="number" placeholder="Nhập số lượng" value={ngEntryForm.quantity} onChange={(e) => setNgEntryForm((f) => ({ ...f, quantity: e.target.value }))} className="mt-1 w-full" readOnly={readOnly} />
                </div>
                <div className="w-full">
                  <Label className="text-xs">Nguyên nhân NG</Label>
                  {isHydrated ? (
                    <Select value={ngEntryForm.reason} onValueChange={(value) => setNgEntryForm((f) => ({ ...f, reason: value }))} disabled={readOnly}>
                      <SelectTrigger className="mt-1 w-full"><SelectValue placeholder="Chọn nguyên nhân" /></SelectTrigger>
                      <SelectContent>{ngReasons.map((r) => <SelectItem key={r.id} value={r.name}>[{r.code || ""}] {r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input className="mt-1 w-full" placeholder="Chọn nguyên nhân" readOnly />
                  )}
                </div>
              </div>
              <div className="flex flex-col w-full sm:flex-row sm:justify-end mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 w-full sm:w-auto"
                  onClick={handleAddNgEntry}
                  disabled={readOnly || !ngEntryForm.quantity || !ngEntryForm.reason}
                >
                  <Plus className="h-4 w-4" />Thêm mới
                </Button>
              </div>
              <div className="border rounded-lg overflow-x-auto -mx-1 px-1">
                <table className="w-full text-xs min-w-[280px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-2 sm:px-3 py-2 text-left whitespace-nowrap">STT</th>
                      <th className="px-2 sm:px-3 py-2 text-left whitespace-nowrap">Thời gian</th>
                      <th className="px-2 sm:px-3 py-2 text-left whitespace-nowrap">SL</th>
                      <th className="px-2 sm:px-3 py-2 text-left min-w-[100px]">Nguyên nhân</th>
                      <th className="px-2 sm:px-3 py-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {ngEntries.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                      </tr>
                    )}
                    {ngEntries.map((entry, idx) => (
                      <tr key={entry.id} className="border-t">
                        <td className="px-2 sm:px-3 py-2">{idx + 1}</td>
                        <td className="px-2 sm:px-3 py-2 whitespace-nowrap">{entry.time}</td>
                        <td className="px-2 sm:px-3 py-2">{entry.quantity}</td>
                        <td className="px-2 sm:px-3 py-2 break-words max-w-[140px] sm:max-w-none">{entry.reason}</td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleRemoveNgEntry(entry.id)}
                            disabled={readOnly}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-3 sm:p-4 min-w-0 overflow-hidden">
              <h3 className="font-semibold text-center mb-4 text-sm sm:text-base">Nguyên nhân ngừng máy</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
                <div className="w-full">
                  <Label className="text-xs">Khoảng dừng (IoT)</Label>
                  {isHydrated ? (
                    <div className="mt-1 space-y-1 w-full">
                      <Input
                        className="w-full"
                        placeholder="VD: 07:45 – 07:52"
                        value={updateForm.stoppageInterval}
                        onChange={(e) => setUpdateForm((f) => ({ ...f, stoppageInterval: e.target.value }))}
                        readOnly={readOnly}
                        list="iot-stoppage-intervals"
                      />
                      <datalist id="iot-stoppage-intervals">
                        {iotStoppageIntervals.map((it) => (
                          <option key={it} value={it} />
                        ))}
                      </datalist>
                    </div>
                  ) : (
                    <Input className="mt-1 w-full" placeholder="-- Chọn khoảng dừng --" readOnly />
                  )}
                </div>
                <div className="w-full">
                  <Label className="text-xs">Nguyên nhân</Label>
                  {isHydrated ? (
                    <Select value={updateForm.stoppageReason} onValueChange={(value) => setUpdateForm((f) => ({ ...f, stoppageReason: value }))} disabled={readOnly}>
                      <SelectTrigger className="mt-1 w-full"><SelectValue placeholder="Chọn nguyên nhân" /></SelectTrigger>
                      <SelectContent>{stoppageReasons.map((r) => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input className="mt-1 w-full" placeholder="Chọn nguyên nhân" readOnly />
                  )}
                </div>
              </div>
              <div className="flex flex-col w-full sm:flex-row sm:justify-end mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 w-full sm:w-auto"
                  onClick={handleAddStoppageEntry}
                  disabled={readOnly || !updateForm.stoppageInterval || !updateForm.stoppageReason}
                >
                  <Plus className="h-4 w-4" />Thêm mới
                </Button>
              </div>
              <div className="border rounded-lg overflow-x-auto -mx-1 px-1">
                <table className="w-full text-xs min-w-[300px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-2 sm:px-3 py-2 text-left whitespace-nowrap">STT</th>
                      <th className="px-2 sm:px-3 py-2 text-left whitespace-nowrap">TG khai báo</th>
                      <th className="px-2 sm:px-3 py-2 text-left">Khoảng dừng</th>
                      <th className="px-2 sm:px-3 py-2 text-left min-w-[80px]">Nguyên nhân</th>
                      <th className="px-2 sm:px-3 py-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {stoppageEntries.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-slate-400">Chưa có dữ liệu</td>
                      </tr>
                    )}
                    {stoppageEntries.map((entry, idx) => (
                      <tr key={entry.id} className="border-t">
                        <td className="px-2 sm:px-3 py-2">{idx + 1}</td>
                        <td className="px-2 sm:px-3 py-2 whitespace-nowrap">{entry.time}</td>
                        <td className="px-2 sm:px-3 py-2 break-words max-w-[120px]">{entry.interval}</td>
                        <td className="px-2 sm:px-3 py-2 break-words">{entry.reason}</td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleRemoveStoppageEntry(entry.id)}
                            disabled={readOnly}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-stretch sm:justify-between sm:gap-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="gap-2 min-h-11 flex-1 sm:flex-initial" onClick={() => void handlePauseToggle()} disabled={readOnly || isSubmitting}>
                {isPaused ? <Play className="h-4 w-4 shrink-0" /> : <Pause className="h-4 w-4 shrink-0" />}
                {isPaused ? "Tiếp tục" : "Tạm dừng"}
              </Button>
              {!readOnly && (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 min-h-11 flex-1 sm:flex-initial"
                  onClick={() => {}}
                  disabled={isSubmitting}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Gọi sự cố
                </Button>
              )}
            </div>
            {!readOnly ? (
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2 min-h-11 w-full sm:w-auto" onClick={handleSaveClick} disabled={isSubmitting}>
                  <Save className="h-4 w-4 shrink-0" />
                  Lưu cập nhật
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 text-white gap-2 min-h-11 w-full sm:w-auto" onClick={openCompleteConfirm} disabled={isSubmitting}>
                  <Square className="h-4 w-4 shrink-0" />
                  Hoàn thành
                </Button>
              </div>
            ) : (
              <Badge variant="outline" className="text-slate-600 border-slate-300 self-center text-center py-2 px-3">
                Chế độ chỉ xem (nhiệm vụ đã hoàn thành)
              </Badge>
            )}
          </div>

          <Dialog open={completeConfirmOpen} onOpenChange={setCompleteConfirmOpen}>
            <DialogContent className="!max-w-[min(32rem,calc(100vw-1rem))] max-h-[min(90vh,100dvh)] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Xác nhận hoàn thành</DialogTitle>
                <DialogDescription>
                  Kiểm tra lại số liệu trước khi kết thúc nhiệm vụ.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-slate-500">Mã nhiệm vụ</Label>
                    <Input value={selectedTask.jobId} readOnly className="mt-1 bg-slate-100 min-h-11" />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Thiết bị</Label>
                    <Input value={selectedTask.equipmentName} readOnly className="mt-1 bg-slate-100 min-h-11" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-slate-600">Sản lượng thực tế</Label>
                    <Input
                      type="number"
                      className="mt-1"
                      value={completeForm.actualQuantity}
                      onChange={(e) =>
                        setCompleteForm((s) => ({
                          ...s,
                          actualQuantity: clampInt(e.target.value, 0),
                        }))
                      }
                      readOnly={isSubmitting}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600">Sản lượng NG</Label>
                    <Input
                      type="number"
                      className="mt-1"
                      value={completeForm.ngQuantity}
                      onChange={(e) =>
                        setCompleteForm((s) => ({
                          ...s,
                          ngQuantity: clampInt(e.target.value, 0),
                        }))
                      }
                      readOnly={isSubmitting}
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Ràng buộc: NG &lt; sản lượng thực tế
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={() => setCompleteConfirmOpen(false)}
                    disabled={isSubmitting}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white min-h-11 w-full sm:w-auto"
                    onClick={confirmComplete}
                    disabled={isSubmitting}
                  >
                    Xác nhận kết thúc
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
