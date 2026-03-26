'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  OEE_METRICS,
  type OeeMetric,
  type OeeVariableMapping,
} from '@/features/oee-variable-mapping/api/oee-variable-mapping.api'
import {
  useCreateOeeVariableMapping,
  useUpdateOeeVariableMapping,
} from '@/features/oee-variable-mapping/hooks/useOeeVariableMappings'
import { useIotTelemetryKeys } from '@/features/iot/hooks/useIotDevices'
import { cn } from '@/lib/utils'

const DATA_TYPES = ['Integer', 'Float', 'Boolean', 'String'] as const
type DataType = (typeof DATA_TYPES)[number]

export interface OeeVariableMappingFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assetId: string
  tbIotDeviceId: string
  initial?: OeeVariableMapping | null
}

export function OeeVariableMappingForm({
  open,
  onOpenChange,
  assetId,
  tbIotDeviceId,
  initial,
}: OeeVariableMappingFormProps) {
  const isEdit = Boolean(initial?.id)
  const createMutation = useCreateOeeVariableMapping()
  const updateMutation = useUpdateOeeVariableMapping()
  const { data: telemetryKeys = [], isLoading: telemetryKeysLoading } =
    useIotTelemetryKeys(tbIotDeviceId || undefined)

  const metricOptions = useMemo(
    () => [
      OEE_METRICS.MACHINE_STATUS,
      OEE_METRICS.OUTPUT_COUNTER,
      OEE_METRICS.CURRENT_SPEED,
      OEE_METRICS.TEMPERATURE,
    ] as const,
    [],
  )

  const [oeeMetric, setOeeMetric] = useState<OeeMetric>(OEE_METRICS.MACHINE_STATUS)
  const [telemetryKey, setTelemetryKey] = useState('')
  const [telemetryKeyOpen, setTelemetryKeyOpen] = useState(false)
  const [dataType, setDataType] = useState<DataType>('Integer')
  const [unit, setUnit] = useState('')

  useEffect(() => {
    if (!open) return
    if (initial) {
      setOeeMetric(initial.oeeMetric)
      setTelemetryKey(initial.telemetryKey ?? '')
      setDataType((initial.dataType as DataType) ?? 'Integer')
      setUnit(initial.unit ?? '')
      return
    }
    setOeeMetric(OEE_METRICS.MACHINE_STATUS)
    setTelemetryKey('')
    setDataType('Integer')
    setUnit('')
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    if (isEdit) return
    setTelemetryKey('')
  }, [tbIotDeviceId, open, isEdit])

  useEffect(() => {
    if (!open || !isEdit || !initial) return
    if (!telemetryKey) return
    if (telemetryKeys.length === 0) return
    const stillExists = telemetryKeys.includes(telemetryKey)
    if (!stillExists) {
      setTelemetryKey(initial.telemetryKey ?? '')
    }
  }, [telemetryKeys, telemetryKey, open, isEdit, initial])

  const saving = createMutation.isPending || updateMutation.isPending
  const canSubmit = Boolean(assetId && tbIotDeviceId && telemetryKey.trim() && oeeMetric)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || saving) return

    if (isEdit && initial) {
      updateMutation.mutate(
        {
          id: initial.id,
          assetId,
          dto: {
            tbIotDeviceId,
            telemetryKey: telemetryKey.trim(),
            dataType,
            unit: unit.trim() || undefined,
          },
        },
        {
          onSuccess: () => onOpenChange(false),
        },
      )
      return
    }

    createMutation.mutate(
      {
        assetId,
        tbIotDeviceId,
        oeeMetric,
        telemetryKey: telemetryKey.trim(),
        dataType,
        unit: unit.trim() || undefined,
      },
      {
        onSuccess: () => onOpenChange(false),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Cập nhật OEE Variable' : 'Thêm OEE Variable'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>OEE Metric</Label>
            <Select value={oeeMetric} onValueChange={(v) => setOeeMetric(v as OeeMetric)}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn OEE metric" />
              </SelectTrigger>
              <SelectContent>
                {metricOptions.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>TB Telemetry Key</Label>
            <Popover open={telemetryKeyOpen} onOpenChange={setTelemetryKeyOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  disabled={!tbIotDeviceId}
                  className={cn('w-full justify-between', !telemetryKey && 'text-muted-foreground')}
                >
                  {telemetryKey || (tbIotDeviceId ? 'Chọn telemetry key' : 'Assign Gateway trước')}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[470px] p-0">
                <Command>
                  <CommandInput placeholder="Search telemetry key..." />
                  <CommandList>
                    <CommandEmpty>
                      {telemetryKeysLoading ? 'Đang tải telemetry keys...' : 'Không có telemetry key'}
                    </CommandEmpty>
                    <CommandGroup>
                      {telemetryKeys.map((key) => (
                        <CommandItem
                          key={key}
                          value={key}
                          onSelect={() => {
                            setTelemetryKey(key)
                            setTelemetryKeyOpen(false)
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              telemetryKey === key ? 'opacity-100' : 'opacity-0',
                            )}
                          />
                          {key}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Data Type</Label>
              <Select value={dataType} onValueChange={(v) => setDataType(v as DataType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn data type" />
                </SelectTrigger>
                <SelectContent>
                  {DATA_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Unit</Label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="vd: pcs" />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={!canSubmit || saving}>
              {saving ? 'Đang lưu...' : isEdit ? 'Cập nhật' : 'Thêm'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

