"use client"

import { useState, useEffect, useMemo } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { AlertTriangle, Circle, Wifi, WifiOff, Loader2, ArrowUpRight, ArrowDownRight, Clock } from "lucide-react"
import { useRealtimeMachineStatus } from "@/hooks/useRealtimeMachineStatus"
import { Device, ProductionTask } from "@/lib/types"
import { format } from "date-fns"

// ==================== Types ====================
// Device interface is imported from @/lib/api-production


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

const STATUS_CONFIG = {
  'Chạy':   { bar: 'bg-[#22D3A5]',  dot: 'bg-success',  label: 'RUN',    textColor: 'text-white' },
  'Dừng':   { bar: 'bg-[#F25A5A]',  dot: 'bg-danger',    label: 'ERROR',  textColor: 'text-white' },
  'Chờ':    { bar: 'bg-[#F6A623]',  dot: 'bg-warning', label: 'IDLE',   textColor: 'text-white' },
  'Offline':{ bar: 'bg-[#64748b]',  dot: 'bg-muted-foreground',   label: 'OFFLINE',textColor: 'text-muted-foreground' },
}

import { useDevices } from "@/features/device/hooks/useDevices"
import { useProductionTasks } from "@/features/production/hooks/useProductionTasks"

export default function DashboardPage() {
  const [selectedArea, setSelectedArea] = useState("all")
  const [sortBy, setSortBy] = useState("name")
  const [currentTime, setCurrentTime] = useState("--:--:--")

  // React Query Hooks
  const { data: devices = [], isLoading: loadingDevices } = useDevices()
  const { data: tasks = [], isLoading: loadingTasks } = useProductionTasks()

  // WebSocket hook
  const { statusMap, connected } = useRealtimeMachineStatus()

  const loading = loadingDevices || loadingTasks

  // --------- Clock ---------
  useEffect(() => {
    const tick = () => setCurrentTime(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // --------- Build machine cards (merge device list + task list + ws statusMap) ---------
  const machines: OEEMachine[] = useMemo(() => {
    return devices.map(d => {
      // Tìm nhiệm vụ đang chờ/chạy trên máy này (ưu tiên JOB đang thực hiện)
      const task = tasks.filter(t => t.key === d.key).sort((a, b) => 
        new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      )[0]

      const wsEntry = Object.values(statusMap).find(
        s => s.key === d.key || s.deviceName === d.deviceName
      )

      let fallbackStatus = 'Offline'
      let forceRun = false
      if (task) {
        const hasInProgress = (task.shifts || []).some(s => {
          const st = s.status?.toLowerCase() || ''
          return st.includes('chạy') || st.includes('đang') || st.includes('thực hiện') || st === 'in-progress'
        })
        const hasCompleted = (task.shifts || []).some(s => s.status?.toLowerCase().includes('hoàn') || s.status?.toLowerCase() === 'completed')
        
        if (hasInProgress) {
          fallbackStatus = 'Chạy'
          forceRun = true // Ép luôn trạng thái Chạy nếu Nhiệm vụ đang thực hiện
        }
        else if (hasCompleted) fallbackStatus = 'Chờ'
        else fallbackStatus = 'Chờ'
      }

      let rawStatus = wsEntry?.status || fallbackStatus
      if (forceRun) {
        rawStatus = 'Chạy'
      } else if (!wsEntry?.status || wsEntry?.status?.toLowerCase() === 'offline') {
        rawStatus = fallbackStatus
      }

      const status = normalizeStatus(rawStatus)
      const actualQty = wsEntry?.actualQty ?? (task?.actualQuantity || 0)
      const targetQty = task?.targetQuantity || 0
      const ngQty = 0 // Placeholder, có thể mở rộng sau

      // Tính toán OEE sơ bộ
      const qRate = actualQty > 0 ? ((actualQty - ngQty) / actualQty) * 100 : 100
      const aRate = status === 'Chạy' ? 85.5 : (status === 'Offline' ? 0 : 50.2) // Mock logic
      const pRate = (actualQty > 0 && targetQty > 0) ? Math.min(100, (actualQty / targetQty) * 100) : 0
      const oee = (aRate * pRate * qRate) / 10000

      return {
        id: d._id,
        key: d.key,
        name: d.deviceName,
        area: d.areaName,
        model: d.model,
        status,
        jobId: task?.jobId,
        productCode: task?.productId,
        targetQty,
        actualQty,
        ngQty,
        a: aRate,
        p: pRate,
        q: qRate,
        oee: oee,
        shiftTime: task?.shifts?.[0]?.shiftName || "08:00 - 17:20"
      }
    })
  }, [devices, tasks, statusMap])

  function normalizeStatus(raw: string | undefined): OEEMachine['status'] {
    if (!raw) return 'Offline'
    const r = raw.toLowerCase()
    if (r.includes('chạy') || r.includes('run') || r.includes('đang') || r.includes('thực hiện')) return 'Chạy'
    if (r.includes('dừng') || r.includes('error') || r.includes('stop') || r.includes('fault')) return 'Dừng'
    if (r.includes('chờ') || r.includes('idle') || r.includes('wait') || r.includes('pending') || r.includes('hoàn')) return 'Chờ'
    return 'Offline'
  }

  // --------- Unique areas từ dữ liệu thực ---------
  const uniqueAreas = Array.from(new Set(devices.map(d => d.areaName).filter(Boolean)))

  // --------- Filter & Sort ---------
  const filtered = machines.filter(m => selectedArea === 'all' || m.area === selectedArea)

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'status') {
      const order: Record<string, number> = { 'Chạy': 0, 'Chờ': 1, 'Dừng': 2, 'Offline': 3 }
      return (order[a.status] ?? 3) - (order[b.status] ?? 3)
    }
    return a.name.localeCompare(b.name)
  })

  // --------- Overall OEE Calculation ---------
  const overallStats = useMemo(() => {
    if (filtered.length === 0) return { oee: 0, a: 0, p: 0, q: 0 }
    // Chỉ tính cho các máy đang hoạt động (không Offline)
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

  // --------- Summary counts ---------
  const chayCount   = filtered.filter(m => m.status === 'Chạy').length
  const choCount    = filtered.filter(m => m.status === 'Chờ').length
  const dungCount   = filtered.filter(m => m.status === 'Dừng').length
  const offlineCount = filtered.filter(m => m.status === 'Offline').length

  return (
    <AppLayout>
      <div className="min-h-screen bg-background -m-6 p-6 font-sans">
        
        {/* Overall Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* OEE Card */}
          <div className="rounded-xl border border-primary/20 bg-card p-5 shadow-[0_0_20px_rgba(59,91,217,0.1)] relative overflow-hidden group hover:border-primary/40 transition-all">
             <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-primary/20 transition-all" />
             <h3 className="text-primary font-bold text-xs tracking-widest uppercase mb-4">Overall OEE</h3>
             <div className="flex items-end justify-between relative z-10">
                <span className="text-foreground font-black text-5xl tabular-nums tracking-tighter">
                  {overallStats.oee.toFixed(1)}%
                </span>
                <div className="text-right">
                  <div className="text-success text-sm font-bold">+2.1%</div>
                  <div className="text-primary/50 text-xs font-semibold">vs target</div>
                </div>
             </div>
          </div>
          
          {/* Availability Card */}
          <div className="rounded-xl border border-accent/20 bg-card p-5 shadow-[0_0_20px_rgba(34,196,208,0.1)] relative overflow-hidden group hover:border-accent/40 transition-all">
             <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-accent/20 transition-all" />
             <h3 className="text-accent font-bold text-xs tracking-widest uppercase mb-4">Availability</h3>
             <div className="flex items-end justify-between relative z-10">
                <span className="text-foreground font-black text-5xl tabular-nums tracking-tighter">
                  {overallStats.a.toFixed(1)}%
                </span>
                <div className="text-right">
                  <div className="text-success text-sm font-bold">+1.4%</div>
                  <div className="text-accent/50 text-xs font-semibold">vs target</div>
                </div>
             </div>
          </div>

          {/* Performance Card */}
          <div className="rounded-xl border border-gold/20 bg-card p-5 shadow-[0_0_20px_rgba(232,184,75,0.1)] relative overflow-hidden group hover:border-gold/40 transition-all">
             <div className="absolute top-0 right-0 w-32 h-32 bg-gold/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-gold/20 transition-all" />
             <h3 className="text-gold font-bold text-xs tracking-widest uppercase mb-4">Performance</h3>
             <div className="flex items-end justify-between relative z-10">
                <span className="text-foreground font-black text-5xl tabular-nums tracking-tighter">
                  {overallStats.p.toFixed(1)}%
                </span>
                <div className="text-right">
                  <div className="text-danger text-sm font-bold">-0.8%</div>
                  <div className="text-gold/50 text-xs font-semibold">vs target</div>
                </div>
             </div>
          </div>

          {/* Quality Card */}
          <div className="rounded-xl border border-success/20 bg-card p-5 shadow-[0_0_20px_rgba(34,211,165,0.1)] relative overflow-hidden group hover:border-success/40 transition-all">
             <div className="absolute top-0 right-0 w-32 h-32 bg-success/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-success/20 transition-all" />
             <h3 className="text-success font-bold text-xs tracking-widest uppercase mb-4">Quality</h3>
             <div className="flex items-end justify-between relative z-10">
                <span className="text-foreground font-black text-5xl tabular-nums tracking-tighter">
                  {overallStats.q.toFixed(1)}%
                </span>
                <div className="text-right">
                  <div className="text-success text-sm font-bold">+0.3%</div>
                  <div className="text-success/50 text-xs font-semibold">vs target</div>
                </div>
             </div>
          </div>
        </div>

        {/* Header: Area & Status */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <span className="text-gray-500 font-semibold text-sm">Area:</span>
            
            <button
              onClick={() => setSelectedArea('all')}
              className={cn("px-4 py-1.5 rounded-sm text-sm font-bold transition-colors",
                selectedArea === 'all'
                  ? "bg-primary text-white"
                  : "bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              Tất cả
            </button>
            {uniqueAreas.map(area => (
              <button
                key={area}
                onClick={() => setSelectedArea(area)}
                className={cn("px-4 py-1.5 rounded-sm text-sm font-bold transition-colors",
                  selectedArea === area
                    ? "bg-primary text-white"
                    : "bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                {area}
              </button>
            ))}

            <div className="ml-6 flex items-center gap-3">
              <span className="text-gray-500 font-semibold text-sm">Sort by:</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-8 w-36 text-sm bg-card border-border text-foreground rounded-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Machine Name</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={cn("flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-bold",
              connected ? "bg-green-900/30 text-green-500 border border-green-900/50" : "bg-red-900/30 text-red-500 border border-red-900/50"
            )}>
              {connected ? <><Circle className="h-2 w-2 fill-current" /> REALTIME</> : <><Circle className="h-2 w-2 fill-current" /> OFFLINE</>}
            </div>
            <div className="text-gray-400 font-bold text-lg tabular-nums tracking-widest">{currentTime}</div>
          </div>
        </div>

        <h2 className="text-gray-500 font-bold text-sm tracking-[0.2em] mb-4">MACHINE STATUS</h2>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            <span className="ml-3 text-gray-400">Đang tải danh sách thiết bị...</span>
          </div>
        )}

        {/* Machine Cards Grid */}
        {!loading && (
          <>
            {sorted.length === 0 ? (
              <div className="text-center py-20 text-gray-500">
                Chưa có thiết bị nào. Vào <strong>Thiết Lập Dữ Liệu → Thiết bị</strong> để thêm.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {sorted.map(machine => {
                  const cfg = STATUS_CONFIG[machine.status]
                  return (
                    <div
                      key={machine.id}
                      className={cn(
                        "rounded-md overflow-hidden flex flex-col h-[280px] text-white shadow-lg transition-transform hover:scale-[1.02]",
                        machine.status === 'Chạy' ? 'bg-success' :
                        machine.status === 'Dừng' ? 'bg-danger' :
                        machine.status === 'Chờ'  ? 'bg-warning' : 'bg-muted'
                      )}
                    >
                      {/* Header */}
                      <div className="flex justify-between items-start p-4 pb-2">
                        <div className="min-w-0 pr-2">
                          <h2 className="font-black text-xl lg:text-2xl tracking-wide truncate" title={machine.name}>
                            {machine.name}
                          </h2>
                          <div className="text-white/70 text-sm mt-1 truncate" title={machine.area}>
                            {machine.area}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-sm tracking-widest uppercase opacity-90">{cfg.label}</span>
                        </div>
                      </div>

                      {/* OEE Big Value */}
                      <div className={cn("px-4 py-6 flex-1", 
                        machine.status === 'Chạy' ? 'bg-[#0e6030]' :
                        machine.status === 'Dừng' ? 'bg-[#8c1c25]' :
                        machine.status === 'Chờ'  ? 'bg-[#92400e]' : 'bg-gray-700'
                      )}>
                        <div className="text-white/80 text-xs font-bold tracking-widest uppercase mb-1">OEE</div>
                        <div className="font-bold text-5xl tracking-tighter tabular-nums drop-shadow-md">
                          {machine.oee.toFixed(1)}%
                        </div>
                      </div>

                      {/* Footer: JOB, Output & Progress */}
                      <div className="p-4 pt-3 flex flex-col gap-3">
                        <div className="flex justify-between items-end">
                          <div>
                            <div className="text-white/80 text-[10px] font-bold tracking-widest uppercase mb-0.5">JOB</div>
                            {/* Bạn có thể thay bằng Product Code thực tế nếu có */}
                          </div>
                          <div className="text-right">
                            <div className="text-white/80 text-[10px] font-bold tracking-widest uppercase mb-0.5">OUTPUT</div>
                            <div className="font-bold text-xl tracking-tighter">
                              {machine.actualQty}/{machine.targetQty}
                            </div>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-black/30 rounded-full h-2.5 overflow-hidden">
                          <div 
                            className="bg-gold h-2.5 rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, Math.max(0, machine.p))}%` }} 
                          />
                        </div>
                        <div className="text-gold text-xs font-bold tracking-tighter">
                          {machine.p.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}
