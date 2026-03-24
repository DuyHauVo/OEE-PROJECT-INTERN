"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Search, RotateCcw, Clock, AlertTriangle, Wrench, Zap, Loader2 } from "lucide-react"
import { useDowntimes } from "@/features/production/hooks/useDowntime"
import { useDevices } from "@/features/device/hooks/useDevices"
import { useStoppageReasons } from "@/features/master-data/hooks/useMasterData"
import { format, parse, differenceInSeconds } from "date-fns"

export default function MachineStoppagePage() {
  const [fromDate, setFromDate] = useState(format(new Date(), "yyyy-MM-01"))
  const [toDate, setToDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [selectedEquipment, setSelectedEquipment] = useState("all")
  const [selectedReason, setSelectedReason] = useState("all")

  // API Data
  const { data: devices = [] } = useDevices()
  const { data: reasons = [] } = useStoppageReasons()
  const { data: downtimes = [], isLoading } = useDowntimes({
    key: selectedEquipment === "all" ? undefined : selectedEquipment,
    startDate: fromDate,
    endDate: toDate
  })

  // Filters
  const filteredDowntimes = useMemo(() => {
    return downtimes.filter(d => {
      if (selectedReason !== "all" && d.reasonName !== selectedReason) return false
      return true
    })
  }, [downtimes, selectedReason])

  // Summary Stats
  const stats = useMemo(() => {
    let totalSeconds = 0
    let maintenanceCount = 0
    let incidentCount = 0

    filteredDowntimes.forEach(d => {
      // Calculate duration from intervals
      d.interval.forEach(inv => {
        try {
           const start = parse(inv.startTime, "HH:mm:ss", new Date())
           const end = parse(inv.endTime, "HH:mm:ss", new Date())
           totalSeconds += Math.max(0, differenceInSeconds(end, start))
        } catch (e) { /* ignore invalid format */ }
      })

      // Categorize
      const reasonType = reasons.find(r => r.name === d.reasonName)?.type
      if (reasonType === 'stop' || d.reasonName.toLowerCase().includes('bảo trì')) {
        maintenanceCount++
      } else {
        incidentCount++
      }
    })

    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    const durationStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

    return [
      { label: "Tổng thời gian dừng", value: durationStr, icon: Clock, color: "text-status-stopped", bgColor: "bg-status-stopped/10", borderColor: "border-status-stopped/30" },
      { label: "Số lần ngừng máy", value: filteredDowntimes.length.toString(), icon: AlertTriangle, color: "text-oee-poor", bgColor: "bg-oee-poor/10", borderColor: "border-oee-poor/30" },
      { label: "Dừng do bảo trì", value: maintenanceCount.toString(), icon: Wrench, color: "text-primary", bgColor: "bg-primary/10", borderColor: "border-primary/30" },
      { label: "Dừng do sự cố", value: incidentCount.toString(), icon: Zap, color: "text-status-idle", bgColor: "bg-status-idle/10", borderColor: "border-status-idle/30" },
    ]
  }, [filteredDowntimes, reasons])

  const handleReset = () => {
    setFromDate(format(new Date(), "yyyy-MM-01"))
    setToDate(format(new Date(), "yyyy-MM-dd"))
    setSelectedEquipment("all")
    setSelectedReason("all")
  }

  const formatDuration = (intervals: any[]) => {
    let totalSec = 0
    intervals.forEach(inv => {
      try {
        const start = parse(inv.startTime, "HH:mm:ss", new Date())
        const end = parse(inv.endTime, "HH:mm:ss", new Date())
        totalSec += Math.max(0, differenceInSeconds(end, start))
      } catch (e) {}
    })
    const h = Math.floor(totalSec / 3600)
    const m = Math.floor((totalSec % 3600) / 60)
    const s = totalSec % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Từ ngày</label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Đến ngày</label>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Thiết bị</label>
                <Select value={selectedEquipment} onValueChange={setSelectedEquipment}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Tất cả thiết bị" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả thiết bị</SelectItem>
                    {devices.map(dev => (
                      <SelectItem key={dev._id || dev.id} value={dev.key}>{dev.deviceName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Nguyên nhân</label>
                <Select value={selectedReason} onValueChange={setSelectedReason}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Tất cả nguyên nhân" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả nguyên nhân</SelectItem>
                    {reasons.map(r => (
                      <SelectItem key={r._id || r.id} value={r.name}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Đặt lại
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={stat.label} className={`${stat.bgColor} ${stat.borderColor} border shadow-sm`}>
                <CardContent className="p-4 text-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Data Table */}
        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-semibold text-slate-800">Chi tiết ngừng máy</h3>
                <p className="text-sm text-slate-500">Có {filteredDowntimes.length} bản ghi được tìm thấy</p>
              </div>
              {isLoading && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80">
                    <TableHead className="w-[120px]">NGÀY</TableHead>
                    <TableHead>THIẾT BỊ</TableHead>
                    <TableHead>NGUYÊN NHÂN</TableHead>
                    <TableHead>LOẠI</TableHead>
                    <TableHead>THỜI GIAN DỪNG</TableHead>
                    <TableHead>CHI TIẾT KHOẢNG DỪNG</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-2">
                           <Loader2 className="h-6 w-6 animate-spin" />
                           Đang tải dữ liệu...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredDowntimes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-slate-400 italic">
                        Không có dữ liệu ngừng máy trong khoảng thời gian này
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDowntimes.map((item) => {
                      const reasonType = reasons.find(r => r.name === item.reasonName)?.type
                      return (
                        <TableRow key={item.id || item._id} className="hover:bg-slate-50/30">
                          <TableCell className="text-slate-600">{format(new Date(item.date), "dd/MM/yyyy")}</TableCell>
                          <TableCell className="font-medium text-slate-800">{item.deviceName}</TableCell>
                          <TableCell className="text-slate-700">{item.reasonName}</TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline" 
                              className={reasonType === 'error'
                                ? "bg-status-stopped/10 text-status-stopped border-status-stopped/30" 
                                : "bg-oee-poor/10 text-oee-poor border-oee-poor/30"
                              }
                            >
                              {reasonType === 'error' ? "▲ Lỗi" : "● Dừng"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-semibold text-status-stopped">
                            {formatDuration(item.interval)}
                          </TableCell>
                          <TableCell className="text-xs text-slate-500 font-mono">
                             {item.interval.map((inv, idx) => (
                               <div key={`${item._id || item.id}-interval-${idx}`} className="flex gap-2">
                                 <span>{inv.startTime}</span>
                                 <span>-</span>
                                 <span>{inv.endTime}</span>
                               </div>
                             ))}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
