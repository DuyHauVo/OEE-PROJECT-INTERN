"use client"

import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { GatewaySelector } from "@/components/iot-mapping/gateway-selector"
import { CurrentDataSource } from "@/components/iot-mapping/current-data-source"
import { VariableMappingTable } from "@/components/iot-mapping/variable-mapping-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { VariableMapping } from "@/lib/types"
import { useIotDevices } from "@/features/iot/hooks/useIotDevices"
import { useUpdateAsset } from "@/features/asset/hooks/useAssets"
import {
  useDeleteOeeVariableMapping,
  useOeeVariableMappingsByAsset,
} from "@/features/oee-variable-mapping/hooks/useOeeVariableMappings"
import type { OeeMetric, OeeVariableMapping } from "@/features/oee-variable-mapping/api/oee-variable-mapping.api"
import { OeeVariableMappingForm } from "@/features/oee-variable-mapping/components/OeeVariableMappingForm"

interface IoTMappingTabProps {
  machineId: string
  machineName: string
  linkedDevice: string
  tbIotDeviceId?: string
}

const OEE_METRIC_LABEL: Record<OeeMetric, string> = {
  MACHINE_STATUS: "Machine Status",
  OUTPUT_COUNTER: "Output Counter",
  CURRENT_SPEED: "Current Speed",
  TEMPERATURE: "Temperature",
}

const OEE_METRIC_ROLE: Record<OeeMetric, VariableMapping["role"]> = {
  MACHINE_STATUS: "State",
  OUTPUT_COUNTER: "Counter",
  CURRENT_SPEED: "Custom",
  TEMPERATURE: "Custom",
}

function formatLastSyncTime(lastActivityTime: number | undefined) {
  if (!lastActivityTime) return undefined
  try {
    return new Date(lastActivityTime).toLocaleString()
  } catch {
    return String(lastActivityTime)
  }
}

export function IoTMappingTab({
  machineId,
  machineName,
  linkedDevice,
  tbIotDeviceId,
}: IoTMappingTabProps) {
  const { data: iotDevices = [] } = useIotDevices()
  const updateAsset = useUpdateAsset()

  const { data: mappings = [] } = useOeeVariableMappingsByAsset(machineId)
  const deleteMapping = useDeleteOeeVariableMapping()

  const [assignedDeviceId, setAssignedDeviceId] = useState(tbIotDeviceId ?? "")
  const [pendingDeviceId, setPendingDeviceId] = useState(tbIotDeviceId ?? "")
  const [gatewaySearch, setGatewaySearch] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [editingMapping, setEditingMapping] = useState<OeeVariableMapping | null>(null)

  useEffect(() => {
    setAssignedDeviceId(tbIotDeviceId ?? "")
    setPendingDeviceId(tbIotDeviceId ?? "")
  }, [tbIotDeviceId])

  const gateways = useMemo(() => {
    return iotDevices.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.label || d.name,
      status: d.connected ? ("Online" as const) : ("Offline" as const),
    }))
  }, [iotDevices])

  const filteredGateways = useMemo(() => {
    const q = gatewaySearch.trim().toLowerCase()
    if (!q) return gateways
    return gateways.filter((g) => {
      const name = (g.name ?? "").toLowerCase()
      const code = (g.code ?? "").toLowerCase()
      return name.includes(q) || code.includes(q)
    })
  }, [gateways, gatewaySearch])

  const currentDevice = useMemo(() => {
    return iotDevices.find((d) => d.id === assignedDeviceId)
  }, [iotDevices, assignedDeviceId])

  const variables = useMemo<VariableMapping[]>(() => {
    return mappings.map((m) => ({
      id: m.id,
      variableName: OEE_METRIC_LABEL[m.oeeMetric],
      telemetryKey: m.telemetryKey,
      dataType: (m.dataType as VariableMapping["dataType"]) ?? "Integer",
      unit: m.unit ?? "-",
      role: OEE_METRIC_ROLE[m.oeeMetric],
      liveValue: undefined,
    }))
  }, [mappings])

  const canAssignGateway = Boolean(
    pendingDeviceId && pendingDeviceId !== assignedDeviceId && !updateAsset.isPending,
  )

  function handleGatewayChange(newDeviceId: string) {
    setPendingDeviceId(newDeviceId)
  }

  function handleAssignGateway() {
    if (!pendingDeviceId) {
      toast.error("Vui lòng chọn Gateway trước")
      return
    }
    updateAsset.mutate(
      { id: machineId, dto: { tbIotDeviceId: pendingDeviceId } },
      {
        onSuccess: () => {
          setAssignedDeviceId(pendingDeviceId)
          toast.success("Đã gán gateway cho thiết bị")
        },
        onError: (error: any) => {
          toast.error(error?.response?.data?.message || "Lỗi khi gán gateway")
        },
      },
    )
  }

  function handleAddMapping() {
    if (!assignedDeviceId) {
      toast.error("Vui lòng Assign Gateway trước")
      return
    }
    setEditingMapping(null)
    setFormOpen(true)
  }

  function handleEditMapping(variable: VariableMapping) {
    const raw = mappings.find((m) => m.id === variable.id)
    if (!raw) return
    setEditingMapping(raw)
    setFormOpen(true)
  }

  function handleDeleteMapping(id: string) {
    deleteMapping.mutate(
      { id, assetId: machineId },
      {
        onError: (error: any) => {
          toast.error(error?.response?.data?.message || "Lỗi khi xóa mapping")
        },
      },
    )
  }

  return (
    <div className="space-y-3 overflow-y-auto max-h-[70vh]">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            value={gatewaySearch}
            onChange={(e) => setGatewaySearch(e.target.value)}
            placeholder="Search gateway..."
          />
          <Button
            type="button"
            disabled={!canAssignGateway}
            onClick={handleAssignGateway}
            className="shrink-0"
          >
            {updateAsset.isPending ? "Assigning..." : "Assign Gateway"}
          </Button>
        </div>
        <GatewaySelector
          gateways={filteredGateways}
          currentGatewayId={pendingDeviceId}
          onChange={handleGatewayChange}
        />
      </div>

      <CurrentDataSource
        deviceId={currentDevice?.name ?? assignedDeviceId ?? machineName}
        gatewayName={currentDevice?.label ?? "—"}
        status={currentDevice?.connected ? "Online" : "Offline"}
        lastSyncTime={formatLastSyncTime(currentDevice?.lastActivityTime)}
      />

      <VariableMappingTable
        variables={variables}
        onAdd={handleAddMapping}
        onEdit={handleEditMapping}
        onDelete={handleDeleteMapping}
      />

      <OeeVariableMappingForm
        open={formOpen}
        onOpenChange={setFormOpen}
        assetId={machineId}
        tbIotDeviceId={assignedDeviceId}
        initial={editingMapping}
      />
    </div>
  )
}
