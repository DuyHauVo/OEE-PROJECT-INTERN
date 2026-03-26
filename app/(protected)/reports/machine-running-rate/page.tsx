"use client"

import { useMemo, useState } from "react"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Activity, RefreshCw, Settings } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TimelineVisualizer } from "@/components/machine-running-rate/timeline-visualizer"
import { useAssets } from "@/features/asset/hooks/useAssets"
import { useFilteredAssetsByGroupNode, useGroupNodes } from "@/features/group-node/hooks/useGroupNodes"
import { GroupNodeTreePicker } from "@/features/group-node/components/GroupNodeTreePicker"
import { useTimelineBatch } from "@/features/machine-operation-analysis/hooks/useMachineOperationAnalysis"
import { useQueryClient } from "@tanstack/react-query"
import { toEndOfLocalDayUtcIso, toStartOfLocalDayUtcIso } from "@/lib/date-utils"

export default function MachineRunningRatePage() {
  const { data: assets = [], isLoading: assetsLoading, isError: assetsError } = useAssets()
  const { data: groupNodes = [], isLoading: groupNodesLoading, isError: groupNodesError } = useGroupNodes()

  const [selectedGroupNodeId, setSelectedGroupNodeId] = useState<string | null>(null)

  const today = new Date().toISOString().split("T")[0]
  const [selectedDate, setSelectedDate] = useState<string>(today)
  const [displayMode, setDisplayMode] = useState<"percentage" | "hours">("percentage")

  const filteredAssetsByArea = useFilteredAssetsByGroupNode(selectedGroupNodeId, assets)
  const filteredMachines = useMemo(
    () => filteredAssetsByArea.filter((a) => (a.assetType ?? "MACHINE") === "MACHINE"),
    [filteredAssetsByArea],
  )

  const { startDateUtc, endDateUtc } = useMemo(() => {
    const d = new Date(selectedDate)
    return { startDateUtc: toStartOfLocalDayUtcIso(d), endDateUtc: toEndOfLocalDayUtcIso(d) }
  }, [selectedDate])

  const queryClient = useQueryClient()

  const machineIds = useMemo(() => filteredMachines.map((m) => m.id), [filteredMachines])

  const timelineBatch = useTimelineBatch(machineIds, startDateUtc, endDateUtc)

  const timelineByMachineId = useMemo(() => {
    const map = new Map<string, any[]>()
    for (const item of timelineBatch.data ?? []) {
      if (item?.machineId) map.set(item.machineId, item.data ?? [])
    }
    return map
  }, [timelineBatch.data])

  const isLoading = assetsLoading || groupNodesLoading || timelineBatch.isLoading
  const isError = assetsError || groupNodesError || timelineBatch.isError

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-8 h-8 text-cyan-500" />
              Tỷ Lệ Máy Chạy
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Giám sát trạng thái máy móc theo trục thời gian 24 giờ
            </p>
          </div>
        </div>

        {/* Filter Bar - Sticky */}
        <div className="sticky top-0 z-10 bg-white pb-4">
          <Card className="p-4 border-slate-200">
            <div className="flex items-end gap-4 flex-wrap">
              {/* Area Tree Picker */}
              <GroupNodeTreePicker
                className="flex-1 min-w-[200px] max-w-[280px]"
                groupNodes={groupNodes}
                value={selectedGroupNodeId}
                onChange={setSelectedGroupNodeId}
              />

              {/* Right side: Date + settings + refresh */}
              <div className="ml-auto flex items-end gap-3">
                {/* Date */}
                <div>
                  <Label className="text-xs font-semibold text-slate-600 mb-2 block">
                    NGÀY
                  </Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="h-9 text-sm w-[160px]"
                  />
                </div>

                {/* Settings Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-9 w-9 p-0" title="Cài đặt hiển thị">
                      <Settings className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <div className="p-3 space-y-2 border-b">
                      <div className="text-xs font-semibold text-slate-600">
                        CHẾ ĐỘ HIỂN THỊ
                      </div>
                    </div>
                    <DropdownMenuItem
                      onClick={() => setDisplayMode("percentage")}
                      className={`cursor-pointer ${displayMode === "percentage" ? "bg-blue-50" : ""}`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <input type="radio" checked={displayMode === "percentage"} readOnly className="w-4 h-4" />
                        <span className="text-sm">Hiển thị %</span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setDisplayMode("hours")}
                      className={`cursor-pointer ${displayMode === "hours" ? "bg-blue-50" : ""}`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <input type="radio" checked={displayMode === "hours"} readOnly className="w-4 h-4" />
                        <span className="text-sm">Hiển thị giờ</span>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-4"
                  onClick={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["machine-operation-analysis", "timeline-batch"],
                    })
                  }}
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Timeline Details Section */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Chi tiết theo từng máy</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMachines.map((machine, index) => {
              const timeline = timelineByMachineId.get(machine.id) ?? []
              const day = timeline.find((d: any) => d.date === selectedDate) ?? timeline[0]

              const segments = (day?.segments ?? []).map((seg: any) => {
                const dayStart = new Date(`${selectedDate}T00:00:00`).getTime()
                const startSec = Math.max(0, Math.round((new Date(seg.startTime).getTime() - dayStart) / 1000))
                const endSec = Math.min(86400, Math.round((new Date(seg.endTime).getTime() - dayStart) / 1000))
                const status =
                  seg.status === "Run" ? "running" : seg.status === "Idle" ? "idle" : seg.status === "Stop" ? "stop" : "offline"
                return {
                  status,
                  startTime: startSec,
                  endTime: endSec,
                  duration: Math.max(0, endSec - startSec),
                } as const
              })

              return (
                <Card key={machine.id} className="p-4 bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <h3 className="text-md font-semibold text-slate-900">
                        {machine.name} ({machine.code})
                      </h3>
                      <span className="text-xs text-slate-500">
                        {selectedDate}
                      </span>
                    </div>
                    {timelineBatch.isLoading ? (
                      <div className="h-8 bg-slate-100 rounded-lg flex items-center justify-center text-xs text-slate-500">
                        Đang tải timeline...
                      </div>
                    ) : day ? (
                      <TimelineVisualizer
                        segments={segments as any}
                        displayMode={displayMode}
                      />
                    ) : (
                      <div className="h-8 bg-gray-300 rounded-lg flex items-center justify-center text-xs text-gray-600">
                        Offline - Không có dữ liệu
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
          {filteredMachines.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              Không có dữ liệu cho lựa chọn này
            </div>
          )}
        </div>
      </div>
    </>
  )
}
