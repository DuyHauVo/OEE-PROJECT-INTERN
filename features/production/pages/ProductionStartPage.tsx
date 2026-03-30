'use client'

import { useMemo, useState } from 'react'
import { useAssignments } from '@/hooks/use-assignments'
import {
  useCompleteProductionLogMutation,
  usePauseProductionLogMutation,
  useResumeProductionLogMutation,
  useStartProductionMutation,
  useUpdateProductionLogMutation,
} from '@/features/production/hooks/useProductionLogs'
import { useStoppageReasons } from '@/features/stoppage-reasons/hooks/useStoppageReasons'
import { filterStoppageReasonsForAsset } from '@/features/stoppage-reasons/utils/stoppage-reason-filters'
import { useNgReasons } from '@/features/ng-reasons/hooks/useNgReasons'
import { filterNgReasonsForProduct } from '@/features/ng-reasons/utils/ng-reason-filters'
import { useWorkShifts } from '@/features/work-shifts/hooks/useWorkShifts'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

type StopLine = { reason: string; category: string; durationSec: number; notes?: string }
type NgLine = { reason: string; quantity: number; notes?: string }

export default function ProductionStartPage() {
  const { tasks } = useAssignments()
  const { data: stoppageReasons = [] } = useStoppageReasons()
  const { data: ngReasons = [] } = useNgReasons()
  const { data: workShifts = [] } = useWorkShifts()
  const activeWorkShifts = useMemo(
    () => workShifts.filter((s) => s.status === 'active'),
    [workShifts],
  )

  const startMutation = useStartProductionMutation()
  const updateMutation = useUpdateProductionLogMutation()
  const completeMutation = useCompleteProductionLogMutation()
  const pauseMutation = usePauseProductionLogMutation()
  const resumeMutation = useResumeProductionLogMutation()

  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [activeLogId, setActiveLogId] = useState<string | null>(null)
  const [selectedShiftId, setSelectedShiftId] = useState('')
  const [goodQuantity, setGoodQuantity] = useState('0')
  const [ngQuantity, setNgQuantity] = useState('0')
  const [notes, setNotes] = useState('')
  const [stopRecords, setStopRecords] = useState<StopLine[]>([])
  const [ngRecords, setNgRecords] = useState<NgLine[]>([])
  const [oeeResult, setOeeResult] = useState<{ a: number; p: number; q: number; oee: number } | null>(null)

  const assignments = useMemo(
    () => tasks.filter((t) => t.status === 'pending' || t.status === 'in-progress'),
    [tasks],
  )

  const selectedTask = assignments.find((t) => t.id === selectedAssignmentId)
  const selectedShift = activeWorkShifts.find((s: any) => s.id === selectedShiftId)
  const stoppageReasonsForTask = useMemo(
    () => filterStoppageReasonsForAsset(stoppageReasons, selectedTask?.equipmentId),
    [stoppageReasons, selectedTask?.equipmentId],
  )

  const ngReasonsForTask = useMemo(
    () => filterNgReasonsForProduct(ngReasons, selectedTask?.productId),
    [ngReasons, selectedTask?.productId],
  )

  const addStopRecord = () => {
    setStopRecords((prev) => [...prev, { reason: '', category: 'STOP', durationSec: 0, notes: '' }])
  }

  const addNgRecord = () => {
    setNgRecords((prev) => [...prev, { reason: '', quantity: 0, notes: '' }])
  }

  const canStart = Boolean(selectedAssignmentId) && !activeLogId

  const handleStart = async () => {
    if (!selectedAssignmentId) return
    const log = await startMutation.mutateAsync({
      assignmentId: selectedAssignmentId,
      shiftId: selectedShiftId || undefined,
      shiftName: selectedShift?.name || undefined,
    })
    setActiveLogId(log.id)
    setGoodQuantity(String(log.goodQuantity))
    setNgQuantity(String(log.ngQuantity))
    setStopRecords(log.stopRecords || [])
    setNgRecords(log.ngRecords || [])
    toast.success(`Đã bắt đầu lệnh ${log.jobId}`)
  }

  const handleSaveProgress = async () => {
    if (!activeLogId) return
    await updateMutation.mutateAsync({
      id: activeLogId,
      dto: {
        goodQuantity: Number(goodQuantity || 0),
        ngQuantity: Number(ngQuantity || 0),
        stopRecords: stopRecords.map((s) => ({
          ...s,
          durationSec: Number(s.durationSec || 0),
        })),
        ngRecords: ngRecords.map((n) => ({
          ...n,
          quantity: Number(n.quantity || 0),
        })),
        notes,
      },
    })
  }

  const handleComplete = async () => {
    if (!activeLogId) return
    const log = await completeMutation.mutateAsync({
      id: activeLogId,
      dto: {
        goodQuantity: Number(goodQuantity || 0),
        ngQuantity: Number(ngQuantity || 0),
        stopRecords,
        ngRecords,
        notes,
      },
    })
    setOeeResult({
      a: Number(log.availabilityPct || 0),
      p: Number(log.performancePct || 0),
      q: Number(log.qualityPct || 0),
      oee: Number(log.oeePct || 0),
    })
    setActiveLogId(null)
  }

  return (
    <div className="space-y-4 p-4">
      <Card className="p-4 space-y-4">
        <h1 className="text-xl font-semibold">Bắt đầu sản xuất</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label>Lệnh sản xuất</Label>
            <Select value={selectedAssignmentId} onValueChange={setSelectedAssignmentId}>
              <SelectTrigger className="mt-1.5"><SelectValue placeholder="Chọn lệnh" /></SelectTrigger>
              <SelectContent>
                {assignments.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.jobId} - {item.equipmentName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Ca làm việc</Label>
            <Select value={selectedShiftId} onValueChange={setSelectedShiftId}>
              <SelectTrigger className="mt-1.5"><SelectValue placeholder="Chọn ca" /></SelectTrigger>
              <SelectContent>
                {activeWorkShifts.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleStart} disabled={!canStart || startMutation.isPending}>Bắt đầu</Button>
          <Button
            variant="outline"
            disabled={!activeLogId || pauseMutation.isPending}
            onClick={() => activeLogId && pauseMutation.mutate(activeLogId)}
          >
            Tạm dừng
          </Button>
          <Button
            variant="outline"
            disabled={!activeLogId || resumeMutation.isPending}
            onClick={() => activeLogId && resumeMutation.mutate(activeLogId)}
          >
            Tiếp tục
          </Button>
        </div>
        {selectedTask && (
          <div className="text-sm text-muted-foreground">
            Thiết bị: {selectedTask.equipmentName} | Sản phẩm: {selectedTask.productCode} | Mục tiêu: {selectedTask.targetQuantity}
          </div>
        )}
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="text-lg font-medium">Cập nhật trong ca</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Sản lượng tốt</Label>
            <Input value={goodQuantity} onChange={(e) => setGoodQuantity(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>Sản lượng NG</Label>
            <Input value={ngQuantity} onChange={(e) => setNgQuantity(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>Ghi chú</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1.5" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Chờ</Label>
            <Button size="sm" variant="outline" onClick={addStopRecord}>Thêm</Button>
          </div>
          {stopRecords.map((row, idx) => (
            <div key={`stop-${idx}`} className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <Select
                value={row.reason}
                onValueChange={(val) =>
                  setStopRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, reason: val } : item)))
                }
              >
                <SelectTrigger><SelectValue placeholder="Lý do dừng" /></SelectTrigger>
                <SelectContent>
                  {stoppageReasonsForTask.map((r: any) => (
                    <SelectItem key={r.id} value={r.name || r.code}>{r.name || r.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Category"
                value={row.category}
                onChange={(e) =>
                  setStopRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, category: e.target.value } : item)))
                }
              />
              <Input
                type="number"
                placeholder="Duration (sec)"
                value={row.durationSec}
                onChange={(e) =>
                  setStopRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, durationSec: Number(e.target.value || 0) } : item)))
                }
              />
              <Input
                placeholder="Ghi chú"
                value={row.notes || ''}
                onChange={(e) =>
                  setStopRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, notes: e.target.value } : item)))
                }
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>NG theo lý do</Label>
            <Button size="sm" variant="outline" onClick={addNgRecord}>Thêm</Button>
          </div>
          {ngRecords.map((row, idx) => (
            <div key={`ng-${idx}`} className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <Select
                value={row.reason}
                onValueChange={(val) =>
                  setNgRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, reason: val } : item)))
                }
              >
                <SelectTrigger><SelectValue placeholder="Lý do NG" /></SelectTrigger>
                <SelectContent>
                  {ngReasonsForTask.map((r: any) => (
                    <SelectItem key={r.id} value={r.name || r.code}>{r.name || r.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="Số lượng"
                value={row.quantity}
                onChange={(e) =>
                  setNgRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, quantity: Number(e.target.value || 0) } : item)))
                }
              />
              <Input
                placeholder="Ghi chú"
                value={row.notes || ''}
                onChange={(e) =>
                  setNgRecords((prev) => prev.map((item, i) => (i === idx ? { ...item, notes: e.target.value } : item)))
                }
              />
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <Button onClick={handleSaveProgress} disabled={!activeLogId || updateMutation.isPending}>Lưu cập nhật</Button>
          <Button onClick={handleComplete} disabled={!activeLogId || completeMutation.isPending}>Hoàn thành</Button>
        </div>
      </Card>

      {oeeResult && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-medium">Kết quả OEE</h3>
            <Badge>{oeeResult.oee.toFixed(2)}%</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Availability: {oeeResult.a.toFixed(2)}% | Performance: {oeeResult.p.toFixed(2)}% | Quality: {oeeResult.q.toFixed(2)}%
          </p>
        </Card>
      )}
    </div>
  )
}
