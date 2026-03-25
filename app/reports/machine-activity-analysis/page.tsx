"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { ProductionTable } from "@/components/machine-running-rate/production-table"
import { mockMachineData, mockMachineOperationalData } from "@/lib/mock-machine-data"
import { Activity, Calendar, ChevronLeft, ChevronRight, BarChart3 } from "lucide-react"
import { cn } from "@/lib/utils"

const STATUS_COLORS = {
  running: "bg-cyan-500",
  stop: "bg-red-500",
  idle: "bg-yellow-400",
  offline: "bg-gray-400",
}

const STATUS_LABELS = {
  running: "Chạy",
  stop: "Dừng",
  idle: "Chờ",
  offline: "Offline",
}

const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

export default function MachineActivityAnalysisPage() {
  const [selectedMachine, setSelectedMachine] = useState<string>("P1")
  const [weekOffset, setWeekOffset] = useState<number>(0)
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null)

  // Get 7 days of data for selected machine
  const machineData = useMemo(() => {
    const allData = mockMachineOperationalData[selectedMachine] || []
    return allData.slice(0, 7)
  }, [selectedMachine])

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  // Prepare data for bar chart comparing running ratios
  const chartData = useMemo(() => {
    return machineData.map((dayData) => {
      const totalTime =
        dayData.dailyStats.runningTime +
        dayData.dailyStats.stopTime +
        dayData.dailyStats.idleTime +
        dayData.dailyStats.offlineTime

      const runningRatio = totalTime > 0 ? (dayData.dailyStats.runningTime / totalTime) * 100 : 0

      return {
        name: new Date(dayData.date).toLocaleDateString("vi-VN", { weekday: "short", day: "numeric" }),
        "Tỷ lệ chạy": parseFloat(runningRatio.toFixed(1)),
      }
    })
  }, [machineData])

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-8 h-8 text-cyan-500" />
            Phân Tích Hoạt Động Máy
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Xem chi tiết timeline 24 giờ từng ngày trong tuần
          </p>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 border-slate-200 bg-white">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-end justify-between">
            {/* Machine Selector */}
            <div className="w-full md:w-48">
              <label className="text-xs font-semibold text-slate-600 block mb-2">
                Chọn Máy
              </label>
              <Select value={selectedMachine} onValueChange={setSelectedMachine}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {mockMachineData.map((machine) => (
                    <SelectItem key={machine.machineId} value={machine.machineId}>
                      {machine.machineId}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Week Navigation */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setWeekOffset(weekOffset - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium text-slate-600 min-w-20 text-center">
                Tuần {Math.abs(weekOffset) + 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setWeekOffset(weekOffset + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>

        {/* 7-Day Timeline Grid */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-cyan-500" />
            Timeline 24 Giờ - 7 Ngày
          </h2>

          {machineData.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {machineData.map((dayData, dayIdx) => (
                <Card key={dayData.date} className="p-4 border-slate-200">
                  {/* Day Header */}
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {new Date(dayData.date).toLocaleDateString("vi-VN", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </h3>
                  </div>

                  {/* Hour Markers */}
                  <div className="flex gap-0 text-xs font-semibold text-slate-600 mb-2">
                    {Array.from({ length: 25 }, (_, i) => (
                      <div key={i} className="flex-1 text-center px-0 text-[10px]">
                        {String(i).padStart(2, "0")}
                      </div>
                    ))}
                  </div>

                  {/* Timeline Bar */}
                  <div className="relative flex gap-0 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                    {dayData.segments.map((segment, segIdx) => {
                      const width = ((segment.endTime - segment.startTime) / 86400) * 100
                      const segmentKey = `${dayData.date}-${segIdx}`
                      const isHovered = hoveredSegment === segmentKey
                      const statusColor = STATUS_COLORS[segment.status]
                      const statusLabel = STATUS_LABELS[segment.status]

                      return (
                        <div
                          key={segmentKey}
                          className={cn(
                            "relative transition-all cursor-pointer group",
                            statusColor,
                            isHovered && "opacity-90 shadow-md z-10"
                          )}
                          style={{ width: `${width}%` }}
                          onMouseEnter={() => setHoveredSegment(segmentKey)}
                          onMouseLeave={() => setHoveredSegment(null)}
                          title={`${statusLabel}: ${formatTime(segment.startTime)} - ${formatTime(segment.endTime)}`}
                        >
                          {/* Tooltip */}
                          {isHovered && (
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-slate-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-20 shadow-lg">
                              <div className="font-semibold">{statusLabel}</div>
                              <div>{formatTime(segment.startTime)} - {formatTime(segment.endTime)}</div>
                              <div>{formatDuration(segment.endTime - segment.startTime)}</div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* Daily Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-cyan-500" />
                      <span className="text-slate-600">
                        Chạy: {formatDuration(dayData.dailyStats.runningTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-slate-600">
                        Dừng: {formatDuration(dayData.dailyStats.stopTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-yellow-400" />
                      <span className="text-slate-600">
                        Chờ: {formatDuration(dayData.dailyStats.idleTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-gray-400" />
                      <span className="text-slate-600">
                        Offline: {formatDuration(dayData.dailyStats.offlineTime)}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center py-8 text-slate-500">Không có dữ liệu</p>
          )}
        </div>

        {/* Running Ratio Comparison Chart */}
        <Card className="p-6 border-slate-200 animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-500" />
            So Sánh Tỷ Lệ Máy Chạy - 7 Ngày
          </h2>
          
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis 
                  stroke="#64748b"
                  label={{ value: "Tỷ lệ (%)", angle: -90, position: "insideLeft", offset: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                  formatter={(value) => `${value}%`}
                />
                <Bar dataKey="Tỷ lệ chạy" fill="#06b6d4" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center py-8 text-slate-500">Không có dữ liệu</p>
          )}
        </Card>

        {/* Legend */}
        <Card className="p-4 bg-gradient-to-r from-slate-50 to-slate-100 border-slate-200">
          <div className="flex flex-wrap gap-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-cyan-500" />
              <span className="text-sm font-medium text-slate-700">Chạy (Running)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500" />
              <span className="text-sm font-medium text-slate-700">Dừng (Stop)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-400" />
              <span className="text-sm font-medium text-slate-700">Chờ (Idle)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-400" />
              <span className="text-sm font-medium text-slate-700">Offline</span>
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}
