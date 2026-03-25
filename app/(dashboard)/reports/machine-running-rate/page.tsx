"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card } from "@/components/ui/card"
import { Activity, Loader2 } from "lucide-react"
import FilterBar from "@/components/machine-running-rate/filter-bar"
import { TimelineVisualizer } from "@/components/machine-running-rate/timeline-visualizer"
import { useMachineRunningRate } from "@/hooks/useMachineRunningRate"

const STATUS_MAP: Record<string, "running" | "stop" | "idle" | "offline"> = {
  Run: "running",
  Running: "running",
  Stop: "stop",
  Stopped: "stop",
  Idle: "idle",
  Offline: "offline",
}

export default function MachineRunningRatePage() {
  const [selectedArea, setSelectedArea] = useState("all")
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  )
  const [displayMode, setDisplayMode] = useState<"percentage" | "hours">(
    "percentage"
  )

  const { data: machines, isLoading, refetch } = useMachineRunningRate(
    selectedDate,
    selectedDate
  )

  const filteredData = useMemo(() => {
    if (!machines || !Array.isArray(machines)) return []
    if (selectedArea === "all") return machines

    const areaMap: { [key: string]: string } = {
      phay: "P",
      tien: "T",
      mai: "M",
    }
    return machines.filter((machine) =>
      machine.key.startsWith(areaMap[selectedArea])
    )
  }, [selectedArea, machines])

  const mapTimelineSegments = (intervals: any[], date: string) => {
    if (!intervals || !Array.isArray(intervals)) return []

    const dayStart = new Date(`${date}T00:00:00Z`).getTime()

    return intervals.map((interval) => {
      const start = new Date(interval.startTime).getTime()
      const end = new Date(interval.endTime).getTime()

      // Convert to seconds from 00:00
      const startTime = Math.max(0, (start - dayStart) / 1000)
      const endTime = Math.min(86400, (end - dayStart) / 1000)

      return {
        status: STATUS_MAP[interval.status] || "offline",
        startTime,
        endTime,
      }
    })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-8 h-8 text-cyan-500" />
              Tỷ Lệ Máy Chạy
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Giám sát trạng thái máy móc theo trục thời gian 24 giờ (Dữ liệu thực tế)
            </p>
          </div>
        </div>

        {/* Filter Bar - Sticky */}
        <div className="sticky top-0 z-10 bg-slate-50/80 backdrop-blur-sm pb-4">
          <FilterBar
            selectedArea={selectedArea}
            selectedDate={selectedDate}
            displayMode={displayMode}
            onAreaChange={setSelectedArea}
            onDateChange={setSelectedDate}
            onDisplayModeChange={setDisplayMode}
            onRefresh={() => refetch()}
          />
        </div>

        {/* Timeline Details Section */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Chi tiết theo từng máy
          </h2>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="w-10 h-10 animate-spin mb-4 text-cyan-500" />
              <p>Đang tải dữ liệu vận hành...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {filteredData.map((machine: any, index: number) => {
                // Backend returns timeline as array of days
                const dayData = machine.timeline?.[0]
                const segments = dayData
                  ? mapTimelineSegments(dayData.intervals, selectedDate)
                  : []

                return (
                  <Card
                    key={machine._id}
                    className="p-4 bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <h3 className="text-md font-semibold text-slate-900">
                            {machine.deviceName || machine.key}
                          </h3>
                          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-mono">
                            {machine.key}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          {machine.summary?.[0] && (
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500">OEE:</span>
                              <span className="font-bold text-cyan-600">
                                {machine.summary[0].oee.toFixed(1)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {segments.length > 0 ? (
                        <TimelineVisualizer
                          segments={segments}
                          displayMode={displayMode}
                        />
                      ) : (
                        <div className="h-20 bg-slate-50 rounded-lg flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200">
                          Không có dữ liệu vận hành trong khoảng thời gian này
                        </div>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          {!isLoading && filteredData.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-500">
              Không tìm thấy máy móc cho khu vực này
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
