"use client"

import { useState, useEffect, useMemo } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { AlertCircle, Circle, TrendingUp, TrendingDown, Clock, Loader2, ArrowUpRight, ArrowDownRight } from "lucide-react"
import { useRealtimeMachineStatus } from "@/features/device/hooks/useRealtimeMachineStatus"
import { useDevices } from "@/features/device/hooks/useDevices"
import { useProductionTasks, useDashboardStats } from "@/features/production/hooks/useProductionTasks"
import { Progress } from "@/components/ui/progress"

// ==================== Types ====================
interface OEEMachine {
  id?: string
  key: string
  name: string
  area: string
  model: string
  status: 'Chạy' | 'Dừng' | 'Chờ' | 'Offline'
  jobId?: string
  productCode?: string
  targetQty: number
  actualQty: number
  ngQty: number
  a: number // Availability %
  p: number // Performance %
  q: number // Quality %
  oee: number // OEE %
  shiftTime?: string
  lastUpdate?: string
}

export default function DashboardPage() {
  const [selectedArea, setSelectedArea] = useState("all")
  const [sortBy, setSortBy] = useState("name")
  const [currentTime, setCurrentTime] = useState("--:--:--")

  // React Query Hooks
  const { data: devices = [], isLoading: loadingDevices } = useDevices()
  const { data: tasks = [], isLoading: loadingTasks } = useProductionTasks()

  // WebSocket hook
  const { statusMap, connected } = useRealtimeMachineStatus()

  // Production Stats (Real-time from TB)
  const { data: dashboardStats = [], isLoading: loadingStats } = useDashboardStats()

  const loading = loadingDevices || loadingTasks || loadingStats

  // --------- Clock ---------
  useEffect(() => {
    const tick = () => setCurrentTime(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // --------- Helper functions for styling ---------
  const getCardBorderColor = (status: string) => {
    switch (status) {
      case "Chạy": return "border-l-4 border-l-green-500"
      case "Chờ": return "border-l-4 border-l-orange-400"
      case "Dừng": return "border-l-4 border-l-red-500"
      default: return "border-l-4 border-l-gray-400"
    }
  }

  const getOEEColor = (oee: number) => {
    if (oee >= 80) return "text-green-500"
    if (oee >= 61) return "text-orange-400"
    return "text-red-500"
  }

  const getOEEBgColor = (oee: number) => {
    if (oee >= 80) return "bg-green-50"
    if (oee >= 61) return "bg-orange-50"
    return "bg-red-50"
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Chạy": return "bg-green-500 text-white"
      case "Chờ": return "bg-orange-400 text-white"
      case "Dừng": return "bg-red-500 text-white"
      default: return "bg-gray-500 text-white"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "Chạy": return "RUN"
      case "Chờ": return "IDLE"
      case "Dừng": return "ERROR"
      default: return "OFFLINE"
    }
  }

  // --------- Build machine cards logic (merged from existing) ---------
  const machines: OEEMachine[] = useMemo(() => {
    const usedDeviceKeys = new Set<string>()
    const cards: OEEMachine[] = []

    // 1. Process all tasks found in the system
    tasks.forEach(task => {
      const device = devices.find(d => d.key === task.key)
      if (!device && !task.key) return 
      
      // Enrich with Real-time statistics from ThingsBoard/Controller stats
      const tbStat = dashboardStats.find(s => s.jobId === task.jobId || (s.key === task.key && s.jobId === task.jobId))

      const wsEntry = Object.values(statusMap).find(
        s => s.key === task.key || s.deviceName === task.deviceName
      )

      const rawStatus = task.status || wsEntry?.status || 'Chờ'
      const status = normalizeStatus(rawStatus)
      
      const targetQty = task.targetQuantity || 0
      const actualQty = tbStat?.realTimeQty ?? (task.actualQuantity || 0)
      const ngQty = task.ngQuantity || 0

      const qRate = actualQty > 0 ? (Math.max(0, actualQty - ngQty) / actualQty) * 100 : 100
      const aRate = status === 'Chạy' ? 85.5 : (status === 'Offline' ? 0 : 50.2) 
      const pRate = (actualQty > 0 && targetQty > 0) ? Math.min(100, (actualQty / targetQty) * 100) : 0
      const oee = (aRate * pRate * qRate) / 10000

      cards.push({
        id: task._id || task.id, // Use task ID as card ID for uniqueness if multiple per device
        key: task.key,
        name: device?.deviceName || task.deviceName || "Thiết bị lạ",
        area: device?.areaName || "N/A",
        model: device?.model || "Standard",
        status,
        jobId: task.jobId,
        productCode: task.productId,
        targetQty,
        actualQty,
        ngQty,
        a: aRate,
        p: pRate,
        q: qRate,
        oee: oee,
        shiftTime: task.shifts?.[0]?.shiftName || "---"
      })

      if (task.key) usedDeviceKeys.add(task.key)
    })

    // 2. Add devices that don't have any active/recent task
    devices.forEach(d => {
      if (!usedDeviceKeys.has(d.key)) {
        cards.push({
          id: d._id,
          key: d.key,
          name: d.deviceName,
          area: d.areaName,
          model: d.model,
          status: 'Offline',
          jobId: undefined,
          productCode: undefined,
          targetQty: 0,
          actualQty: 0,
          ngQty: 0,
          a: 0,
          p: 0,
          q: 100,
          oee: 0,
          shiftTime: "---"
        })
      }
    })

    return cards
  }, [devices, tasks, statusMap, dashboardStats])

  function normalizeStatus(raw: string | undefined): OEEMachine['status'] {
    if (!raw) return 'Offline'
    const r = raw.toLowerCase()
    if (r.includes('chạy') || r.includes('run') || r.includes('đang') || r.includes('thực hiện') || r.includes('in-progress') || r.includes('active')) return 'Chạy'
    if (r.includes('dừng') || r.includes('error') || r.includes('stop') || r.includes('fault') || r.includes('paused')) return 'Dừng'
    if (r.includes('chờ') || r.includes('idle') || r.includes('wait') || r.includes('pending') || r.includes('hoàn')) return 'Chờ'
    return 'Offline'
  }

  // --------- Unique areas ---------
  const uniqueAreas = Array.from(new Set(devices.map(d => d.areaName).filter(Boolean)))

  // --------- Filter & Sort ---------
  const filtered = machines.filter(m => selectedArea === 'all' || m.area === selectedArea)

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'oee') return b.oee - a.oee
    if (sortBy === 'status') {
      const order: Record<string, number> = { 'Chạy': 0, 'Dừng': 1, 'Chờ': 2, 'Offline': 3 }
      return (order[a.status] ?? 3) - (order[b.status] ?? 3)
    }
    // Default sort: Running first, then by name
    const order: Record<string, number> = { 'Chạy': 0, 'Dừng': 1, 'Chờ': 2, 'Offline': 3 }
    const statusDiff = (order[a.status] ?? 3) - (order[b.status] ?? 3)
    if (statusDiff !== 0) return statusDiff
    return a.name.localeCompare(b.name)
  })

  // --------- Overall OEE Calculation ---------
  const overallStats = useMemo(() => {
    if (filtered.length === 0) return { oee: 0, a: 0, p: 0, q: 0 }
    const activeMachines = filtered.filter(m => m.status !== 'Offline')
    if (activeMachines.length === 0) return { oee: 0, a: 0, p: 0, q: 0 }

    const sumA = activeMachines.reduce((sum, m) => sum + m.a, 0)
    const sumP = activeMachines.reduce((sum, m) => sum + m.p, 0)
    const sumQ = activeMachines.reduce((sum, m) => sum + m.q, 0)
    
    const avgA = sumA / activeMachines.length
    const avgP = sumP / activeMachines.length
    const avgQ = sumQ / activeMachines.length
    
    return {
      a: avgA,
      p: avgP,
      q: avgQ,
      oee: (avgA * avgP * avgQ) / 10000 
    }
  }, [filtered])

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header with Title and Clock */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold",
              connected ? "bg-green-100 text-green-700 border border-green-200" : "bg-red-100 text-red-700 border border-red-200"
            )}>
              <div className={cn("w-2 h-2 rounded-full", connected ? "bg-green-500" : "bg-red-500")} />
              {connected ? "REALTIME" : "OFFLINE"}
            </div>
            <div className="text-muted-foreground font-mono font-bold text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              {currentTime}
            </div>
          </div>
        </div>

        {/* Overall Summary Cards (frontend-design style) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
           {/* OEE Card */}
           <div className="rounded-xl border border-blue-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group hover:border-blue-200 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-blue-100 transition-all" />
              <h3 className="text-blue-600 font-bold text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                <TrendingUp className="h-3.5 w-3.5" />
                Overall OEE
              </h3>
              <div className="flex items-end justify-between relative z-10">
                 <span className="text-slate-900 font-black text-4xl tabular-nums tracking-tighter">
                   {overallStats.oee.toFixed(1)}%
                 </span>
                 <div className="text-right">
                   <div className="text-green-600 text-sm font-bold flex items-center justify-end">
                     <ArrowUpRight className="h-3 w-3 mr-0.5" /> 2.1%
                   </div>
                   <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">vs target</div>
                 </div>
              </div>
           </div>

           {/* Availability Card */}
           <div className="rounded-xl border border-teal-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group hover:border-teal-200 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-teal-50 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-teal-100 transition-all" />
              <h3 className="text-teal-600 font-bold text-xs tracking-widest uppercase mb-4">Availability</h3>
              <div className="flex items-end justify-between relative z-10">
                 <span className="text-slate-900 font-black text-4xl tabular-nums tracking-tighter">
                   {overallStats.a.toFixed(1)}%
                 </span>
                 <div className="text-right">
                   <div className="text-green-600 text-sm font-bold flex items-center justify-end">
                     <ArrowUpRight className="h-3 w-3 mr-0.5" /> 1.4%
                   </div>
                   <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">vs target</div>
                 </div>
              </div>
           </div>

           {/* Performance Card */}
           <div className="rounded-xl border border-amber-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group hover:border-amber-200 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-amber-100 transition-all" />
              <h3 className="text-amber-600 font-bold text-xs tracking-widest uppercase mb-4">Performance</h3>
              <div className="flex items-end justify-between relative z-10">
                 <span className="text-slate-900 font-black text-4xl tabular-nums tracking-tighter">
                   {overallStats.p.toFixed(1)}%
                 </span>
                 <div className="text-right">
                   <div className="text-red-500 text-sm font-bold flex items-center justify-end">
                     <ArrowDownRight className="h-3 w-3 mr-0.5" /> 0.8%
                   </div>
                   <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">vs target</div>
                 </div>
              </div>
           </div>

           {/* Quality Card */}
           <div className="rounded-xl border border-emerald-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group hover:border-emerald-200 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-emerald-100 transition-all" />
              <h3 className="text-emerald-600 font-bold text-xs tracking-widest uppercase mb-4">Quality</h3>
              <div className="flex items-end justify-between relative z-10">
                 <span className="text-slate-900 font-black text-4xl tabular-nums tracking-tighter">
                   {overallStats.q.toFixed(1)}%
                 </span>
                 <div className="text-right">
                   <div className="text-green-600 text-sm font-bold flex items-center justify-end">
                     <ArrowUpRight className="h-3 w-3 mr-0.5" /> 0.3%
                   </div>
                   <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">vs target</div>
                 </div>
              </div>
           </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Khu vực:</span>
            <div className="flex p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setSelectedArea("all")}
                className={cn(
                  "px-4 py-1.5 text-xs font-bold rounded-md transition-all",
                  selectedArea === "all" ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                Tất cả
              </button>
              {uniqueAreas.map((area) => (
                <button
                  key={area}
                  onClick={() => setSelectedArea(area)}
                  className={cn(
                    "px-4 py-1.5 text-xs font-bold rounded-md transition-all",
                    selectedArea === area ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  {area}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sắp xếp:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="h-9 w-40 text-xs bg-white border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Tên máy</SelectItem>
                <SelectItem value="oee">OEE cao nhất</SelectItem>
                <SelectItem value="status">Trạng thái</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* MACHINE STATUS Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Machine Status</h2>
            <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-green-600"><Circle className="h-2 w-2 fill-current" /> Chạy</span>
              <span className="flex items-center gap-1.5 text-orange-400"><Circle className="h-2 w-2 fill-current" /> Chờ</span>
              <span className="flex items-center gap-1.5 text-red-500"><Circle className="h-2 w-2 fill-current" /> Dừng</span>
              <span className="flex items-center gap-1.5 text-slate-400"><Circle className="h-2 w-2 fill-current" /> Offline</span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
              <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
              <p className="mt-4 text-slate-400 font-medium">Đang tải dữ liệu máy móc...</p>
            </div>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
              <AlertCircle className="h-10 w-10 text-slate-300" />
              <p className="mt-4 text-slate-400 font-medium text-center px-6">
                Không tìm thấy máy móc nào {selectedArea !== 'all' ? `tại khu vực ${selectedArea}` : ''}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {sorted.map((machine) => {
                const outputPercentage = machine.targetQty > 0 ? (machine.actualQty / machine.targetQty) * 100 : 0
                const oee = machine.oee
                const isError = machine.status === 'Dừng'

                return (
                  <div
                    key={machine.id}
                    className={cn(
                      "rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 bg-white",
                      getCardBorderColor(machine.status),
                      isError && "ring-2 ring-red-100 animate-pulse"
                    )}
                  >
                    {/* Header - Machine ID on Slate */}
                    <div className="p-4 bg-slate-800 flex items-center justify-between">
                      <h3 className="text-lg font-black text-white leading-none">{machine.name}</h3>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{machine.key}</div>
                    </div>

                    {/* Info and Status Row */}
                    <div className="px-5 pt-5 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{machine.area}</p>
                        <p className="text-xs font-bold text-slate-700">{machine.model}</p>
                      </div>
                      <span className={cn("px-3 py-1 rounded-full text-[10px] font-black tracking-widest leading-none", getStatusColor(machine.status))}>
                        {getStatusLabel(machine.status)}
                      </span>
                    </div>

                    {/* OEE - Large and Centered */}
                    <div className={cn("mx-5 mt-4 p-5 rounded-2xl text-center", getOEEBgColor(oee))}>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">OEE Indicator</p>
                      <p className={cn("text-4xl font-black tabular-nums tracking-tighter", getOEEColor(oee))}>
                        {oee.toFixed(1)}%
                      </p>
                    </div>

                    {/* Progress Bar with Markers */}
                    <div className="px-5 mt-4 space-y-1.5">
                      <div className="flex justify-between items-end">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tiến độ sản lượng</p>
                        <p className="text-[11px] font-bold text-slate-700">{outputPercentage.toFixed(1)}%</p>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-1000",
                            oee >= 80 ? "bg-green-500" : oee >= 61 ? "bg-orange-400" : "bg-red-500"
                          )}
                          style={{ width: `${Math.min(outputPercentage, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Footer - Job and Output details */}
                    <div className="p-5 mt-2 flex items-center justify-between border-t border-slate-50 bg-slate-50/50">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] mb-0.5">Nhiệm vụ</p>
                        <p className={cn(
                          "text-xs font-bold font-mono px-2 py-0.5 rounded",
                          machine.status === 'Chạy' ? "bg-green-100 text-green-700" : "text-slate-900"
                        )}>
                          {machine.jobId || "---"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] mb-0.5">Sản lượng</p>
                        <p className="text-xs font-bold text-slate-900">
                          {machine.actualQty} <span className="text-slate-400 font-normal mx-0.5">/</span> {machine.targetQty}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
