"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppLayout } from "@/components/oee/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { masterDataApi } from "@/lib/api/master-data.api"
import { productionApi } from "@/lib/api/production.api"
import { useProductionTasks } from "@/features/production/hooks/useProductionTasks"
import { useWorkShifts } from "@/features/production/hooks/useProductionTasks"
import { useStoppageReasons } from "@/features/master-data/hooks/useMasterData"
import type { ProductionProgressUpdate } from "@/lib/types"
import { Plus, Search, RefreshCw, Clock, CheckCircle2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export default function ProductionUpdatePage() {
  const router = useRouter()
  const { data: assignments = [], isLoading: loadingTasks } = useProductionTasks()
  const { data: stoppageReasons = [] } = useStoppageReasons()
  const { data: workShifts = [] } = useWorkShifts()
  
  const [updates, setUpdates] = useState<ProductionProgressUpdate[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [filterJobId, setFilterJobId] = useState("")
  const [filterShift, setFilterShift] = useState("all")

  // Form state
  const [form, setForm] = useState({
    jobId: "",
    equipmentName: "",
    productCode: "",
    process: "",
    shift: "",
    completedQuantity: "",
    ngQuantity: "",
    stopReasonCode: "",
    stopReasonName: "",
    stopDuration: "",
    notes: "",
  })

  // Autocomplete state
  const [jobSuggestions, setJobSuggestions] = useState<any[]>([])
  const [showJobSuggestions, setShowJobSuggestions] = useState(false)
  const [stopSuggestions, setStopSuggestions] = useState<any[]>([])
  const [showStopSuggestions, setShowStopSuggestions] = useState(false)
  const jobRef = useRef<HTMLDivElement>(null)
  const stopRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (jobRef.current && !jobRef.current.contains(e.target as Node)) {
        setShowJobSuggestions(false)
      }
      if (stopRef.current && !stopRef.current.contains(e.target as Node)) {
        setShowStopSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  function handleJobIdChange(value: string) {
    setForm((f) => ({ ...f, jobId: value, equipmentName: "", productCode: "", process: "" }))
    if (value.trim()) {
      const filtered = assignments.filter((a) =>
        (a.jobId || "").toLowerCase().includes(value.toLowerCase())
      )
      setJobSuggestions(filtered as any)
      setShowJobSuggestions(filtered.length > 0)
    } else {
      setShowJobSuggestions(false)
    }
  }

  function handleJobSelect(assignment: any) {
    setForm((f) => ({
      ...f,
      jobId: assignment.jobId,
      equipmentName: assignment.deviceName,
      productCode: assignment.productId,
      process: assignment.process || "",
    }))
    setShowJobSuggestions(false)
  }

  function handleStopReasonChange(value: string) {
    setForm((f) => ({ ...f, stopReasonName: value, stopReasonCode: "" }))
    if (value.trim()) {
      const filtered = stoppageReasons.filter(
        (r: any) =>
          r.name.toLowerCase().includes(value.toLowerCase()) ||
          r.code.toLowerCase().includes(value.toLowerCase())
      )
      setStopSuggestions(filtered)
      setShowStopSuggestions(filtered.length > 0)
    } else {
      setShowStopSuggestions(false)
    }
  }

  function handleStopReasonSelect(reason: any) {
    setForm((f) => ({ ...f, stopReasonCode: reason.code, stopReasonName: reason.name }))
    setShowStopSuggestions(false)
  }

  function handleOpenDialog() {
    setForm({
      jobId: "",
      equipmentName: "",
      productCode: "",
      process: "",
      shift: "",
      completedQuantity: "",
      ngQuantity: "",
      stopReasonCode: "",
      stopReasonName: "",
      stopDuration: "",
      notes: "",
    })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!form.jobId || !form.shift) return
    const now = new Date()
    const timestamp = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`

    const newUpdate: ProductionProgressUpdate = {
      id: String(Date.now()),
      timestamp,
      jobId: form.jobId,
      equipmentName: form.equipmentName,
      productCode: form.productCode,
      process: form.process,
      shift: form.shift,
      completedQuantity: parseInt(form.completedQuantity) || 0,
      ngQuantity: parseInt(form.ngQuantity) || 0,
      stopReasonCode: form.stopReasonCode,
      stopReasonName: form.stopReasonName,
      stopDuration: parseInt(form.stopDuration) || 0,
      notes: form.notes,
    }

    setUpdates((prev) => [newUpdate, ...prev])
    setDialogOpen(false)
  }

  const filteredUpdates = updates.filter((u) => {
    const matchJob = filterJobId ? u.jobId.toLowerCase().includes(filterJobId.toLowerCase()) : true
    const matchShift = filterShift !== "all" ? u.shift === filterShift : true
    return matchJob && matchShift
  })

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Section: Cập nhật tiến độ sản xuất */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="text-lg font-semibold">Cập nhật tiến độ sản xuất</h2>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 bg-card p-4 rounded-lg border">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">MÃ NHIỆM VỤ</span>
            <Input
              placeholder="Nhập mã JOB..."
              value={filterJobId}
              onChange={(e) => setFilterJobId(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">CA SẢN XUẤT</span>
            <Select value={filterShift} onValueChange={setFilterShift}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                {(workShifts as any[]).map((s: any) => (
                  <SelectItem key={s.id || s._id} value={s.shiftName || s.name}>
                    {s.shiftName || s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="bg-primary">
            <Search className="h-4 w-4 mr-2" />
            Lọc
          </Button>
          <Button variant="outline" onClick={() => { setFilterJobId(""); setFilterShift("all") }}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <span className="ml-auto text-sm text-muted-foreground font-medium">
            {filteredUpdates.length} bản ghi
          </span>
        </div>

        {/* List */}
        <div className="bg-card rounded-lg border overflow-hidden">
          <div className="px-5 py-3 border-b">
            <h3 className="text-sm font-semibold">Danh sách cập nhật tiến độ sản xuất</h3>
          </div>

          {filteredUpdates.length === 0 ? (
            <div className="flex items-center justify-center min-h-64">
              <p className="text-muted-foreground text-sm">
                Chọn một nhiệm vụ từ danh sách để cập nhật tiến độ sản xuất
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="whitespace-nowrap">STT</TableHead>
                    <TableHead className="whitespace-nowrap">THỜI GIAN</TableHead>
                    <TableHead className="whitespace-nowrap">MÃ NHIỆM VỤ</TableHead>
                    <TableHead className="whitespace-nowrap">THIẾT BỊ</TableHead>
                    <TableHead className="whitespace-nowrap">MÃ SP</TableHead>
                    <TableHead className="whitespace-nowrap">CÔNG ĐOẠN</TableHead>
                    <TableHead className="whitespace-nowrap">CA SX</TableHead>
                    <TableHead className="whitespace-nowrap text-right">SL HOÀN THÀNH</TableHead>
                    <TableHead className="whitespace-nowrap text-right">SL NG</TableHead>
                    <TableHead className="whitespace-nowrap">NGUYÊN NHÂN DỪNG</TableHead>
                    <TableHead className="whitespace-nowrap text-right">TG DỪNG (phút)</TableHead>
                    <TableHead className="whitespace-nowrap">GHI CHÚ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUpdates.map((u, idx) => (
                    <TableRow key={u.id} className="hover:bg-muted/30">
                      <TableCell className="text-muted-foreground text-sm">{idx + 1}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm">{u.timestamp}</TableCell>
                      <TableCell>
                        <span 
                          className="font-medium text-primary text-sm cursor-pointer hover:underline"
                          onClick={() => router.push(`/production/task-detail/${u.jobId}`)}
                        >
                          {u.jobId}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm whitespace-nowrap">{u.equipmentName}</TableCell>
                      <TableCell className="text-sm">{u.productCode}</TableCell>
                      <TableCell className="text-sm">{u.process}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {u.shift}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          "font-semibold text-sm",
                          u.completedQuantity > 0 ? "text-status-running" : "text-muted-foreground"
                        )}>
                          {u.completedQuantity.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          "font-semibold text-sm",
                          u.ngQuantity > 0 ? "text-status-stopped" : "text-muted-foreground"
                        )}>
                          {u.ngQuantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        {u.stopReasonCode ? (
                          <div className="flex items-center gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5 text-status-idle shrink-0" />
                            <span className="whitespace-nowrap">
                              [{u.stopReasonCode}] {u.stopReasonName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {u.stopDuration > 0 ? (
                          <div className="flex items-center justify-end gap-1">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{u.stopDuration}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-32 truncate">
                        {u.notes || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cập nhật tiến độ sản xuất</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Row 1: Job ID + Equipment */}
            <div className="grid grid-cols-2 gap-4">
              {/* Job ID autocomplete */}
              <div ref={jobRef} className="relative">
                <Label className="text-sm font-medium">
                  Mã nhiệm vụ <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="Nhập mã JOB..."
                  value={form.jobId}
                  onChange={(e) => handleJobIdChange(e.target.value)}
                  className="mt-1.5"
                  autoComplete="off"
                />
                {showJobSuggestions && (
                  <div className="absolute z-50 top-full mt-1 w-full bg-popover border rounded-md shadow-lg max-h-52 overflow-y-auto">
                    {jobSuggestions.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-start gap-2"
                        onClick={() => handleJobSelect(a)}
                      >
                        <div>
                          <div className="font-medium text-primary">{a.jobId}</div>
                          <div className="text-xs text-muted-foreground">
                            {a.equipmentName} · {a.productCode} · {a.process}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Equipment (auto-filled) */}
              <div>
                <Label className="text-sm font-medium">Thiết bị</Label>
                <Input
                  value={form.equipmentName}
                  readOnly
                  placeholder="Tự động điền..."
                  className="mt-1.5 bg-muted/50"
                />
              </div>
            </div>

            {/* Row 2: Product code + Process */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Mã sản phẩm</Label>
                <Input value={form.productCode} readOnly placeholder="Tự động điền..." className="mt-1.5 bg-muted/50" />
              </div>
              <div>
                <Label className="text-sm font-medium">Công đoạn</Label>
                <Input value={form.process} readOnly placeholder="Tự động điền..." className="mt-1.5 bg-muted/50" />
              </div>
            </div>

            {/* Row 3: Shift + Quantities */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium">
                  Ca sản xuất <span className="text-destructive">*</span>
                </Label>
                <Select value={form.shift} onValueChange={(v) => setForm((f) => ({ ...f, shift: v }))}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Chọn ca..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(workShifts as any[]).map((s: any) => (
                      <SelectItem key={s.id || s._id} value={s.shiftName || s.name}>
                        {s.shiftName || s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">SL hoàn thành</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.completedQuantity}
                  onChange={(e) => setForm((f) => ({ ...f, completedQuantity: e.target.value }))}
                  placeholder="0"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">SL NG</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.ngQuantity}
                  onChange={(e) => setForm((f) => ({ ...f, ngQuantity: e.target.value }))}
                  placeholder="0"
                  className="mt-1.5"
                />
              </div>
            </div>

            {/* Row 4: Stop reason autocomplete + duration */}
            <div className="grid grid-cols-2 gap-4">
              <div ref={stopRef} className="relative">
                <Label className="text-sm font-medium">Nguyên nhân ngừng máy</Label>
                <Input
                  placeholder="Nhập hoặc tìm nguyên nhân..."
                  value={form.stopReasonName}
                  onChange={(e) => handleStopReasonChange(e.target.value)}
                  className="mt-1.5"
                  autoComplete="off"
                />
                {showStopSuggestions && (
                  <div className="absolute z-50 top-full mt-1 w-full bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {stopSuggestions.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className="w-full text-left px-3 py-2 text-sm hover:bg-muted"
                        onClick={() => handleStopReasonSelect(r)}
                      >
                        <span className="font-medium text-primary mr-2">[{r.code}]</span>
                        {r.name}
                        <div className="text-xs text-muted-foreground">{r.description}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label className="text-sm font-medium">Mã nguyên nhân</Label>
                <Input
                  value={form.stopReasonCode}
                  readOnly
                  placeholder="Tự động điền..."
                  className="mt-1.5 bg-muted/50"
                />
              </div>
            </div>

            {/* Row 5: Duration + Notes */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Thời gian dừng (phút)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.stopDuration}
                  onChange={(e) => setForm((f) => ({ ...f, stopDuration: e.target.value }))}
                  placeholder="0"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Ghi chú</Label>
                <Input
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Ghi chú thêm..."
                  className="mt-1.5"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Hủy
              </Button>
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={handleSave}
                disabled={!form.jobId || !form.shift}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Lưu cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
