"use client"

import { useState, useEffect, useMemo } from "react"
import { useDashboardMachines } from "@/features/dashboard/hooks/useDashboardMachines"
import { useGroupNodes } from "@/features/group-node/hooks/useGroupNodes"
import { GroupNodeTreePicker } from "@/features/group-node/components/GroupNodeTreePicker"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { DashboardMachine } from "@/features/dashboard/api/dashboard.api"

// ─── helpers (pure, no hooks) ────────────────────────────────────────────────

function getCardBorderColor(status: string) {
  switch (status) {
    case "running": return "border-l-4 border-l-green-500"
    case "idle":    return "border-l-4 border-l-orange-400"
    case "error":   return "border-l-4 border-l-red-500"
    default:        return "border-l-4 border-l-gray-400"
  }
}
function getOEEColor(oee: number) {
  if (oee >= 80) return "text-green-500"
  if (oee >= 61) return "text-orange-400"
  return "text-red-500"
}
function getOEEBgColor(oee: number) {
  if (oee >= 80) return "bg-green-100"
  if (oee >= 61) return "bg-orange-100"
  return "bg-red-100"
}
function getStatusColor(status: string) {
  switch (status) {
    case "running": return "bg-green-500 text-white"
    case "idle":    return "bg-orange-400 text-white"
    case "error":   return "bg-red-500 text-white"
    default:        return "bg-gray-600 text-white"
  }
}
function formatSec(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}
function outputPct(actual: number, target: number) {
  return target > 0 ? (actual / target) * 100 : 0
}

function getCardTheme(status: string) {
  switch (status) {
    case "running":
      return {
        headerBg: "bg-[#4ade80]", // green-400
        bodyBg: "bg-[#86efac]",   // green-300
        ringValue: "text-[#166534]", // dark green
        ringTrack: "text-[#bbf7d0]", // light green
      }
    case "idle":
      return {
        headerBg: "bg-orange-400",
        bodyBg: "bg-orange-300",
        ringValue: "text-orange-800",
        ringTrack: "text-orange-200",
      }
    case "error":
      return {
        headerBg: "bg-red-500",
        bodyBg: "bg-red-400",
        ringValue: "text-red-900",
        ringTrack: "text-red-200",
      }
    default:
      return {
        headerBg: "bg-slate-400",
        bodyBg: "bg-slate-300",
        ringValue: "text-slate-700",
        ringTrack: "text-slate-200",
      }
  }
}

function MachineCard({ machine }: { machine: DashboardMachine }) {
  const [timerSec, setTimerSec] = useState(machine.runTimeSec)

  useEffect(() => {
    setTimerSec(machine.runTimeSec)
  }, [machine.runTimeSec])

  useEffect(() => {
    if (machine.status !== "running") return
    const id = setInterval(() => setTimerSec((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [machine.status])

  const displayTime = formatSec(timerSec)
  const theme = getCardTheme(machine.status)
  const isError = machine.status === "error"

  const radius = 38
  const circumference = 2 * Math.PI * radius
  const strokeDasharray = `${(Math.min(machine.oee, 100) / 100) * circumference} ${circumference}`

  return (
    <div
      className={cn(
        "rounded-xl shadow-lg border border-black/10 overflow-hidden transition-all hover:shadow-xl hover:scale-[1.02]",
        isError && "animate-pulse"
      )}
      style={{ animation: isError ? "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" : "none" }}
    >
      {/* Header */}
      <div className={cn("pt-4 pb-3 flex flex-col items-center justify-center border-b border-black/5", theme.headerBg)}>
        <h3 className="text-4xl font-bold tracking-tight text-black">{machine.name}</h3>
        <p className="text-sm font-semibold tracking-wide text-black mt-1 uppercase">
          {machine.status} - {displayTime}
        </p>
      </div>

      {/* Body */}
      <div className={cn("p-6 flex flex-col items-center space-y-8", theme.bodyBg)}>
        {/* OEE Donut Chart */}
        <div className="relative w-56 h-56">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r={radius}
              stroke="currentColor" strokeWidth="12" fill="none"
              className={theme.ringTrack}
            />
            <circle
              cx="50" cy="50" r={radius}
              stroke="currentColor" strokeWidth="12" fill="none"
              strokeDasharray={strokeDasharray}
              strokeLinecap="butt"
              className={theme.ringValue}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[4rem] leading-none font-bold text-black tracking-tighter">
              {machine.oee.toFixed(1)}
            </span>
            <span className="text-base font-bold text-black/80 mt-2">% OEE</span>
          </div>
        </div>

        {/* Job & Output Info */}
        <div className="w-full flex items-end justify-between px-2">
          <div className="text-left">
            <p className="text-xs font-bold text-black/60 uppercase tracking-widest mb-1">Mã SP</p>
            <p className="text-[1.1rem] font-bold text-black">{machine.jobId || "---"}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-black/60 uppercase tracking-widest mb-1">Sản lượng</p>
            <p className="text-[1.1rem] font-bold text-black">
              {machine.actualQty.toLocaleString("en-US")} / {machine.targetQty.toLocaleString("en-US")}
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={cn("py-3 px-6 flex justify-between items-center bg-black/5 backdrop-blur-sm border-t border-black/10", theme.bodyBg)}>
        <span className="text-xs font-bold text-black/80">08:00 - 17:20</span>
        <span className="text-xs font-bold text-black/80">Tỷ lệ chạy: {machine.availability.toFixed(1)}%</span>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false)
  const [selectedGroupNodeId, setSelectedGroupNodeId] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState("name")
  const [currentTime, setCurrentTime] = useState("--:--:--")

  const { data: groupNodes = [] } = useGroupNodes()
  const { data: machines = [] } = useDashboardMachines(selectedGroupNodeId)

  // Client-only flag to avoid Radix hydration mismatch
  useEffect(() => { setMounted(true) }, [])

  // Clock — stays in parent because it's a simple string, no Radix involved
  useEffect(() => {
    const tick = () =>
      setCurrentTime(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const sortedMachines = useMemo(() => {
    return [...machines].sort((a, b) => {
      if (sortBy === "oee") return b.oee - a.oee
      if (sortBy === "status") {
        const order = { running: 0, idle: 1, error: 2 }
        return (order[a.status] ?? 3) - (order[b.status] ?? 3)
      }
      return a.name.localeCompare(b.name)
    })
  }, [machines, sortBy])

  return (
    <div className="space-y-6">
      {/* Title + clock */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <span className="text-sm font-mono text-muted-foreground">{currentTime}</span>
      </div>

      {/* Filters — client-only to prevent Radix aria-controls hydration mismatch */}
      {mounted && (
        <div className="flex items-end gap-4 flex-wrap">
          <GroupNodeTreePicker
            groupNodes={groupNodes}
            value={selectedGroupNodeId}
            onChange={setSelectedGroupNodeId}
            className="min-w-[220px] max-w-[300px]"
          />
          <div className="flex items-end gap-2">
            <span className="text-sm text-muted-foreground pb-2">Sort by:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="h-9 w-36 text-xs bg-slate-200 border-slate-300 text-slate-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Machine Name</SelectItem>
                <SelectItem value="oee">OEE</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Summary */}
      {machines.length > 0 && (
        <div className="flex items-center gap-6 text-sm">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            Running: <strong>{machines.filter((m) => m.status === "running").length}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            Idle: <strong>{machines.filter((m) => m.status === "idle").length}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            Error: <strong>{machines.filter((m) => m.status === "error").length}</strong>
          </span>
        </div>
      )}

      {/* Cards */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Machine Status</h2>
        {machines.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            Không có dữ liệu cho khu vực này
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sortedMachines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
