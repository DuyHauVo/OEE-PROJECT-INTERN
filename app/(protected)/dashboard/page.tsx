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

// ─── MachineCard — owns its own tick so the parent never re-renders per-second ─

function MachineCard({ machine }: { machine: DashboardMachine }) {
  const [timerSec, setTimerSec] = useState(machine.runTimeSec)

  // Sync to server value whenever a new poll arrives
  useEffect(() => {
    setTimerSec(machine.runTimeSec)
  }, [machine.runTimeSec])

  // Tick only while running
  useEffect(() => {
    if (machine.status !== "running") return
    const id = setInterval(() => setTimerSec((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [machine.status])

  const displayTime = formatSec(timerSec)
  const statusLabel = (() => {
    switch (machine.status) {
      case "running": return `RUN – ${displayTime}`
      case "idle":    return `IDLE – ${displayTime}${machine.alert ? ` | Lý do: ${machine.alert}` : " | Lý do: Chờ phôi WIP"}`
      case "error":   return `ERROR – ${displayTime} | Lý do: ${machine.alert || "Lỗi máy"}`
      default:        return "PENDING"
    }
  })()

  const pct = outputPct(machine.actualQty, machine.targetQty)
  const isError = machine.status === "error"

  return (
    <div
      className={cn(
        "rounded-xl shadow-lg overflow-hidden transition-all hover:shadow-xl hover:scale-105 bg-white",
        getCardBorderColor(machine.status),
        isError && "animate-pulse",
      )}
      style={{ animation: isError ? "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" : "none" }}
    >
      {/* Header */}
      <div className="p-4 bg-slate-700 border-b border-slate-600">
        <h3 className="text-xl font-bold text-center text-white">{machine.name}</h3>
      </div>

      {/* Status + Area */}
      <div className="px-4 pt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-600">{machine.areaName}</span>
        <span className={cn("px-3 py-1 rounded-full text-xs font-bold", getStatusColor(machine.status))}>
          {machine.status.toUpperCase()}
        </span>
      </div>

      {/* Status label */}
      <div className="px-4 py-2 text-sm font-medium text-slate-600">{statusLabel}</div>

      {/* OEE */}
      <div className={cn("p-6 text-center", getOEEBgColor(machine.oee))}>
        <p className="text-xs font-semibold text-slate-700 uppercase mb-2">OEE</p>
        <p className={cn("text-4xl font-bold", getOEEColor(machine.oee))}>
          {machine.oee.toFixed(1)}%
        </p>
        <div className="mt-2 flex justify-center gap-4 text-xs text-slate-600">
          <span>A: {machine.availability.toFixed(0)}%</span>
          <span>P: {machine.performance.toFixed(0)}%</span>
          <span>Q: {machine.quality.toFixed(0)}%</span>
        </div>
      </div>

      {/* Job + Output */}
      <div className="p-4 space-y-3 bg-slate-50">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide mb-1 font-semibold">Mã nhiệm vụ</p>
            <p className="text-slate-700 font-bold text-sm">{machine.jobId || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide mb-1 font-semibold">Sản lượng</p>
            <p className="text-slate-700 font-bold text-sm">{machine.actualQty} / {machine.targetQty}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="h-3 w-full bg-slate-300 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                machine.oee >= 80 ? "bg-green-500" : machine.oee >= 61 ? "bg-orange-400" : "bg-red-500",
              )}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-600 text-right font-medium">{pct.toFixed(1)}%</p>
        </div>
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
