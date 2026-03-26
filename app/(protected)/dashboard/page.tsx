"use client"

import { useState, useEffect, useMemo } from "react"
import { useMachineOEEMock } from "@/features/reports/hooks/useReportsMock"
import { useProductionStore } from "@/features/production/store/production.store"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { AlertTriangle, Circle, TrendingUp, TrendingDown } from "lucide-react"

const areas = [
  { id: "all", name: "Tất cả", value: null },
  { id: "phay", name: "Khu P (Phay)", value: "Khu P (Phay)" },
  { id: "tien", name: "Khu T (Tiện)", value: "Khu T (Tiện)" },
  { id: "mai", name: "Khu M (Mài)", value: "Khu M (Mài)" },
]

export default function DashboardPage() {
  const { data: machineOEEData = [] } = useMachineOEEMock()
  const progressLogs = useProductionStore((s) => s.progressLogs)

  const jobMapping = useMemo(() => {
    const mapping: Record<string, string> = {}
    const equipmentMapping: Record<string, string[]> = {
      "VF4-Máy phay 01": ["M-01"],
      "VF4-Máy phay 02": ["M-02"],
      "VF4-Máy phay 03": ["M-03"],
      "Tiện CNC 01": ["T-CNC01"],
      "Tiện CNC 02": ["T-CNC02"],
      "Tiện CNC 03": ["T-CNC03"],
    }

    progressLogs.forEach((update) => {
      const machineIds = equipmentMapping[update.equipmentName]
      if (machineIds) {
        machineIds.forEach((machineId) => {
          mapping[machineId] = update.jobId
        })
      }
    })

    machineOEEData.forEach((machine) => {
      if (!mapping[machine.id]) {
        const machineHash = machine.id
          .split("")
          .reduce((acc, char) => acc + char.charCodeAt(0), 0)
          .toString()
          .padStart(8, "0")
        mapping[machine.id] = `JOB${machineHash}`
      }
    })

    return mapping
  }, [progressLogs, machineOEEData])

  const [selectedArea, setSelectedArea] = useState("all")
  const [sortBy, setSortBy] = useState("name")
  const [currentTime, setCurrentTime] = useState("--:--:--")
  const [machineTimers, setMachineTimers] = useState<Record<string, number>>({})

  // Card border color based on status
  const getCardBorderColor = (status: string) => {
    switch (status) {
      case "running":
        return "border-l-4 border-l-green-500"
      case "idle":
        return "border-l-4 border-l-orange-400"
      case "error":
        return "border-l-4 border-l-red-500"
      default:
        return "border-l-4 border-l-gray-400"
    }
  }

  // OEE color
  const getOEEColor = (oee: number) => {
    if (oee >= 80) return "text-green-500"
    if (oee >= 61) return "text-orange-400"
    return "text-red-500"
  }

  // OEE background - bright, clear colors without overlay
  const getOEEBgColor = (oee: number) => {
    if (oee >= 80) return "bg-green-100"
    if (oee >= 61) return "bg-orange-100"
    return "bg-red-100"
  }

  // Format seconds to HH:MM:SS
  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`
  }

  // Status label with time
  const getStatusLabel = (machine: any) => {
    const timer = machineTimers[machine.id] || 0
    const displayTime = formatTime(timer)

    switch (machine.status) {
      case "running":
        return `RUN – ${displayTime}`
      case "idle":
        return `IDLE – ${displayTime} | ${
          machine.alert ? `Lý do: ${machine.alert}` : "Lý do: Chờ phôi WIP"
        }`
      case "error":
        return `ERROR – ${displayTime} | Lý do: ${
          machine.alert || "Lỗi máy"
        }`
      default:
        return "PENDING"
    }
  }

  // Get output percentage
  const getOutputPercentage = (actual: number, target: number) => {
    return target > 0 ? (actual / target) * 100 : 0
  }

  // Get JobID for machine
  const getJobId = (machineId: string) => {
    return jobMapping[machineId] || "No Job"
  }

  // Status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "running":
        return "bg-green-500 text-white"
      case "idle":
        return "bg-orange-400 text-white"
      case "error":
        return "bg-red-500 text-white"
      default:
        return "bg-gray-600 text-white"
    }
  }

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      )
    }
    updateTime()
    const interval = setInterval(updateTime, 1000)
    return () => clearInterval(interval)
  }, [])

  // Update machine timers every second
  useEffect(() => {
    const interval = setInterval(() => {
      setMachineTimers((prev) => {
        const updated = { ...prev }
        machineOEEData.forEach((machine) => {
          if (!updated[machine.id]) {
            // Parse initial time from runTime
            const parts = machine.runTime.split(":")
            updated[machine.id] =
              parseInt(parts[0]) * 3600 +
              parseInt(parts[1]) * 60 +
              parseInt(parts[2])
          } else if (machine.status === "running") {
            updated[machine.id]++
          }
        })
        return updated
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [machineOEEData])

  const selectedAreaValue = areas.find((a) => a.id === selectedArea)?.value
  const filteredMachines = selectedAreaValue
    ? machineOEEData.filter((m) => m.area === selectedAreaValue)
    : machineOEEData

  const sortedMachines = [...filteredMachines].sort((a, b) => {
    if (sortBy === "oee") return b.oee - a.oee
    if (sortBy === "status") {
      const order = { running: 0, idle: 1, error: 2 }
      return (
        (order[a.status as keyof typeof order] ?? 3) -
        (order[b.status as keyof typeof order] ?? 3)
      )
    }
    return a.name.localeCompare(b.name)
  })

  const runningCount = filteredMachines.filter((m) => m.status === "running")
    .length
  const idleCount = filteredMachines.filter((m) => m.status === "idle").length
  const errorCount = filteredMachines.filter((m) => m.status === "error").length
  const totalSP = filteredMachines.reduce((sum, m) => sum + m.actualQty, 0)

  return (
    <div className="space-y-6">
        {/* Title */}
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Area:</span>
          {areas.map((area) => (
            <Button
              key={area.id}
              variant="ghost"
              size="sm"
              onClick={() => setSelectedArea(area.id)}
              className={cn(
                "h-8 px-3 text-xs rounded",
                selectedArea === area.id
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-slate-200 text-slate-700 border border-slate-300 hover:bg-slate-300"
              )}
            >
              {area.name}
            </Button>
          ))}
          <span className="text-sm text-muted-foreground ml-4">Sort by:</span>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-8 w-32 text-xs bg-slate-200 border-slate-300 text-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Machine Name</SelectItem>
              <SelectItem value="oee">OEE</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* MACHINE STATUS Section */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Machine Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sortedMachines.map((machine) => {
              const outputPercentage = getOutputPercentage(
                machine.actualQty,
                machine.targetQty
              )
              const oee = machine.oee
              const isError = machine.status === "error"
              const jobId = getJobId(machine.id)

              return (
                <div
                  key={machine.id}
                  className={cn(
                    "rounded-xl shadow-lg overflow-hidden transition-all hover:shadow-xl hover:scale-105 bg-white",
                    getCardBorderColor(machine.status),
                    isError && "animate-pulse"
                  )}
                  style={{
                    animation: isError
                      ? "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                      : "none",
                  }}
                >
                  {/* Header - Machine Name */}
                  <div className="p-4 bg-slate-700 border-b border-slate-600">
                    <h3 className="text-xl font-bold text-center text-white">
                      {machine.name}
                    </h3>
                  </div>

                  {/* Status + Area Row */}
                  <div className="px-4 pt-4 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">
                      {machine.area}
                    </span>
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-bold",
                        getStatusColor(machine.status)
                      )}
                    >
                      {machine.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Status Label with Time */}
                  <div className="px-4 py-2 text-sm font-medium text-slate-600">
                    {getStatusLabel(machine)}
                  </div>

                  {/* OEE - Center & Large */}
                  <div className={cn("p-6 text-center", getOEEBgColor(oee))}>
                    <p className="text-xs font-semibold text-slate-700 uppercase mb-2">
                      OEE
                    </p>
                    <p className={cn("text-4xl font-bold", getOEEColor(oee))}>
                      {oee.toFixed(1)}%
                    </p>
                  </div>

                  {/* Job and Output */}
                  <div className="p-4 space-y-3 bg-slate-50">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-600 uppercase tracking-wide mb-1 font-semibold">
                          Mã nhiệm vụ
                        </p>
                        <p className="text-slate-700 font-bold text-sm">
                          {jobId}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600 uppercase tracking-wide mb-1 font-semibold">
                          Sản lượng
                        </p>
                        <p className="text-slate-700 font-bold text-sm">
                          {machine.actualQty} / {machine.targetQty}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="h-3 w-full bg-slate-300 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            oee >= 80
                              ? "bg-green-500"
                              : oee >= 61
                              ? "bg-orange-400"
                              : "bg-red-500"
                          )}
                          style={{
                            width: `${Math.min(outputPercentage, 100)}%`,
                          }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 text-right font-medium">
                        {outputPercentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
    </div>
  )
}

