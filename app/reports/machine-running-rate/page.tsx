"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity } from "lucide-react"
import FilterBar from "@/components/machine-running-rate/filter-bar"
import { TimelineVisualizer } from "@/components/machine-running-rate/timeline-visualizer"
import { mockMachineData, mockMachineOperationalData } from "@/lib/mock-machine-data"

export default function MachineRunningRatePage() {
  const [selectedArea, setSelectedArea] = useState("all")
  const [selectedDate, setSelectedDate] = useState("03/17/2026")
  const [displayMode, setDisplayMode] = useState<"percentage" | "hours">("percentage")

  const filteredData = useMemo(() => {
    if (selectedArea === "all") {
      return mockMachineData
    }
    const areaMap: { [key: string]: string } = {
      "phay": "P",
      "tien": "T",
      "mai": "M",
    }
    return mockMachineData.filter(
      (machine) =>
        machine.machineId.startsWith(areaMap[selectedArea])
    )
  }, [selectedArea])

  const getAreaLabel = (area: string) => {
    const labels: { [key: string]: string } = {
      all: "Toàn nhà máy",
      phay: "Khu P (Phay)",
      tien: "Khu T (Tiện)",
      mai: "Khu M (Mài)",
    }
    return labels[area] || "Toàn nhà máy"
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
              Giám sát trạng thái máy móc theo trục thời gian 24 giờ
            </p>
          </div>
        </div>

        {/* Filter Bar - Sticky */}
        <div className="sticky top-0 z-10 bg-white pb-4">
          <FilterBar
            selectedArea={selectedArea}
            selectedDate={selectedDate}
            displayMode={displayMode}
            onAreaChange={setSelectedArea}
            onDateChange={setSelectedDate}
            onDisplayModeChange={setDisplayMode}
            onRefresh={() => {}}
          />
        </div>

        {/* Timeline Details Section */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Chi tiết theo từng máy</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredData.map((machine, index) => {
              // Get today's data for the selected machine
              const machineData =
                mockMachineOperationalData[machine.machineId]?.[0]
              
              return (
                <Card key={machine.machineId} className="p-4 bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <h3 className="text-md font-semibold text-slate-900">
                        {machine.machineId}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {machineData ? machineData.date : "Không có dữ liệu"}
                      </span>
                    </div>
                    {machineData ? (
                      <TimelineVisualizer
                        segments={machineData.segments}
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
          {filteredData.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              Không có dữ liệu cho lựa chọn này
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
