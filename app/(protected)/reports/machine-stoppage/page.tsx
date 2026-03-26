'use client'

import { useState, useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useProductionStore } from '@/features/production/store/production.store'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  ComposedChart,
  Legend,
} from 'recharts'
import { AlertCircle, Download, FileSpreadsheet, FileText, Printer, RotateCcw, Search, Clock, Timer, Wrench, AlertTriangle } from 'lucide-react'

interface DeviceDowntime {
  name: string
  duration: number
  count: number
  percentage: number
  hours: string
}

interface ReasonDistribution {
  name: string
  value: number
  count: number
  percentage: number
  color: string
}

interface DetailRow {
  rank: number
  reason: string
  device: string
  count: number
  duration: number
  avg: number
  severity: {
    level: string
    color: string
    bgColor: string
    borderColor: string
  }
}

const REASON_COLORS: { [key: string]: string } = {
  'Hỏng hóc thiết bị': '#ef4444',
  'Thiếu NVL': '#f97316',
  'Nghĩ giữa giờ': '#eab308',
  'Bảo trì định kỳ': '#8b5cf6',
  'Chờ lệnh SX': '#3b82f6',
  'Sự cố điện': '#06b6d4',
  'Khác': '#6b7280',
}

export default function MachineStoppagePage() {
  const [fromDate, setFromDate] = useState('02/01/2025')
  const [toDate, setToDate] = useState('02/26/2025')
  const [selectedDevice, setSelectedDevice] = useState('all')
  const [trendType, setTrendType] = useState<'count' | 'duration'>('duration')

  const progressLogs = useProductionStore((state) => state.progressLogs)

  const uniqueDevices = useMemo(() => {
    const devices = new Set(progressLogs.map((log) => log.equipmentName))
    return Array.from(devices).sort()
  }, [progressLogs])

  const filteredLogs = useMemo(() => {
    return progressLogs.filter((log) => {
      if (selectedDevice !== 'all' && log.equipmentName !== selectedDevice) {
        return false
      }
      return true
    })
  }, [progressLogs, selectedDevice])

  const metrics = useMemo(() => {
    const totalCount = filteredLogs.length
    const totalDuration = filteredLogs.reduce((sum, log) => sum + (log.stopDuration || 0), 0)
    const avgDuration = totalCount > 0 ? totalDuration / totalCount : 0

    const deviceDowntimes = filteredLogs.reduce(
      (acc, log) => {
        if (!acc[log.equipmentName]) {
          acc[log.equipmentName] = { duration: 0, count: 0 }
        }
        acc[log.equipmentName].duration += log.stopDuration || 0
        acc[log.equipmentName].count += 1
        return acc
      },
      {} as Record<string, { duration: number; count: number }>
    )

    const maxDeviceEntry = Object.entries(deviceDowntimes).reduce((max, [name, data]) =>
      data.duration > max.duration ? { name, ...data } : max,
      { name: '-', duration: 0, count: 0 }
    )

    const reasonDowntimes = filteredLogs.reduce(
      (acc, log) => {
        if (!acc[log.stopReasonName]) {
          acc[log.stopReasonName] = { duration: 0, count: 0 }
        }
        acc[log.stopReasonName].duration += log.stopDuration || 0
        acc[log.stopReasonName].count += 1
        return acc
      },
      {} as Record<string, { duration: number; count: number }>
    )

    const topReasonEntry = Object.entries(reasonDowntimes).reduce((max, [name, data]) =>
      data.duration > max.duration ? { name, ...data } : max,
      { name: '-', duration: 0, count: 0 }
    )

    return {
      totalCount,
      totalDuration,
      avgDuration,
      maxDevice: maxDeviceEntry,
      topReason: topReasonEntry,
      topReasonPercentage: totalCount > 0 ? (topReasonEntry.count / totalCount) * 100 : 0,
    }
  }, [filteredLogs])

  const formatMinutesToTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}:${mins.toString().padStart(2, '0')}`
  }

  const formatMinutesToHours = (minutes: number) => {
    const hours = (minutes / 60).toFixed(1)
    return `${hours}h`
  }

  const reasonDistribution = useMemo(() => {
    const counts = filteredLogs.reduce(
      (acc, log) => {
        acc[log.stopReasonName] = (acc[log.stopReasonName] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        value: count,
        count,
        percentage:
          filteredLogs.length > 0 ? (count / filteredLogs.length) * 100 : 0,
        color: REASON_COLORS[name] || '#6b7280',
      }))
      .sort((a, b) => b.count - a.count)
  }, [filteredLogs])

  const deviceDowntime = useMemo(() => {
    const downtimes = filteredLogs.reduce(
      (acc, log) => {
        if (!acc[log.equipmentName]) {
          acc[log.equipmentName] = { duration: 0, count: 0 }
        }
        acc[log.equipmentName].duration += log.stopDuration || 0
        acc[log.equipmentName].count += 1
        return acc
      },
      {} as Record<string, { duration: number; count: number }>
    )

    const result: DeviceDowntime[] = Object.entries(downtimes)
      .map(([name, data]) => {
        const hours = (data.duration / 60).toFixed(1)
        const pct =
          metrics.totalDuration > 0
            ? (data.duration / metrics.totalDuration) * 100
            : 0
        return {
          name,
          duration: data.duration,
          count: data.count,
          percentage: pct,
          hours,
        }
      })
      .sort((a, b) => b.duration - a.duration)

    return result
  }, [filteredLogs, metrics.totalDuration])

  const paretoData = useMemo(() => {
    const reasons = filteredLogs.reduce(
      (acc, log) => {
        const existing = acc.find((item) => item.reason === log.stopReasonName)
        if (existing) {
          existing.duration += log.stopDuration || 0
          existing.count += 1
        } else {
          acc.push({
            reason: log.stopReasonName,
            duration: log.stopDuration || 0,
            count: 1,
          })
        }
        return acc
      },
      [] as Array<{ reason: string; duration: number; count: number }>
    )

    let cumulative = 0
    return reasons
      .sort((a, b) => b.duration - a.duration)
      .map((item) => {
        cumulative += item.duration
        const percentage = (cumulative / metrics.totalDuration) * 100
        return {
          name: item.reason,
          duration: item.duration,
          percentage: Math.min(percentage, 100),
        }
      })
  }, [filteredLogs, metrics.totalDuration])

  const trendData = useMemo(() => {
    const dates = new Set(filteredLogs.map((log) => log.timestamp?.split('T')[0]))
    return Array.from(dates)
      .sort()
      .map((date) => {
        const dayLogs = filteredLogs.filter((log) => log.timestamp?.startsWith(date!))
        const count = dayLogs.length
        const duration = dayLogs.reduce((sum, log) => sum + (log.stopDuration || 0), 0)
        return {
          date,
          count,
          duration,
        }
      })
  }, [filteredLogs])

  const tableData = useMemo(() => {
    const grouped = filteredLogs.reduce(
      (acc, log) => {
        const key = `${log.stopReasonName}-${log.equipmentName}`
        const existing = acc.find((item) => item.key === key)
        if (existing) {
          existing.count += 1
          existing.duration += log.stopDuration || 0
        } else {
          acc.push({
            key,
            reason: log.stopReasonName,
            device: log.equipmentName,
            count: 1,
            duration: log.stopDuration || 0,
          })
        }
        return acc
      },
      [] as Array<{ key: string; reason: string; device: string; count: number; duration: number }>
    )

    return grouped
      .map((item, idx) => {
        const avg = (item.duration / item.count).toFixed(0)
        const totalMinutes = item.duration

        let severityLevel = 'Bình thường'
        let severityColor = 'text-green-600'
        let severityBg = 'bg-green-50'
        let severityBorder = 'border-green-200'

        if (totalMinutes > 300) {
          severityLevel = 'Nghiêm trọng'
          severityColor = 'text-red-600'
          severityBg = 'bg-red-50'
          severityBorder = 'border-red-200'
        } else if (totalMinutes > 150) {
          severityLevel = 'Cần chú ý'
          severityColor = 'text-amber-600'
          severityBg = 'bg-amber-50'
          severityBorder = 'border-amber-200'
        }

        return {
          rank: idx + 1,
          reason: item.reason,
          device: item.device,
          count: item.count,
          duration: item.duration,
          avg: parseInt(avg),
          severity: {
            level: severityLevel,
            color: severityColor,
            bgColor: severityBg,
            borderColor: severityBorder,
          },
        }
      })
      .sort((a, b) => b.duration - a.duration)
  }, [filteredLogs])

  const handleReset = () => {
    setFromDate('02/01/2025')
    setToDate('02/26/2025')
    setSelectedDevice('all')
    setTrendType('duration')
  }

  return (
    <>
      <div className="space-y-6 pb-8">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Báo Cáo Thống Kê & Phân Tích Dừng Máy</h1>
                <p className="text-sm text-gray-600 mt-1">Phân tích tần suất, thời gian và nguyên nhân dừng máy theo thiết bị</p>
              </div>
            </div>
            <div className="flex gap-3 flex-shrink-0">
              <Button variant="outline" size="sm" className="gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                Excel
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <FileText className="w-4 h-4" />
                PDF
              </Button>
              <Button size="sm" className="gap-2 bg-orange-500 hover:bg-orange-600">
                <Printer className="w-4 h-4" />
                In báo cáo
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase">Từ ngày</label>
                <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-40 h-10" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase">Đến ngày</label>
                <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-40 h-10" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase">Thiết bị</label>
                <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                  <SelectTrigger className="w-48 h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả thiết bị</SelectItem>
                    {uniqueDevices.map((device, idx) => (
                      <SelectItem key={`device-${idx}-${device}`} value={device}>
                        {device}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="bg-orange-500 hover:bg-orange-600 h-10 gap-2">
                <Search className="h-4 w-4" />
                Lọc
              </Button>
              <Button variant="outline" onClick={handleReset} className="h-10 gap-2">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Card 1: Total Stops */}
          <Card className="border-t-4 border-t-orange-500 shadow-sm border-l-0">
            <CardContent className="p-4">
              <p className="text-xs font-bold text-orange-600 uppercase tracking-wide">Tổng lần dừng máy</p>
              <p className="text-4xl font-bold text-orange-600 mt-2">{metrics.totalCount}</p>
              <p className="text-xs text-gray-600 mt-1">sự kiện trong tháng</p>
              <p className="text-xs text-orange-600 font-semibold mt-3">+22 so với tháng trước</p>
            </CardContent>
          </Card>

          {/* Card 2: Total Duration */}
          <Card className="border-t-4 border-t-red-500 shadow-sm border-l-0">
            <CardContent className="p-4">
              <p className="text-xs font-bold text-red-600 uppercase tracking-wide">Tổng thời gian dừng</p>
              <p className="text-4xl font-bold text-red-600 mt-2">{formatMinutesToTime(metrics.totalDuration)}</p>
              <p className="text-xs text-gray-600 mt-1">giờ:phút - {metrics.totalDuration} phút</p>
              <p className="text-xs text-red-600 font-semibold mt-3">+0.4 giờ so với tháng trước</p>
            </CardContent>
          </Card>

          {/* Card 3: Average Duration */}
          <Card className="border-t-4 border-t-purple-500 shadow-sm border-l-0">
            <CardContent className="p-4">
              <p className="text-xs font-bold text-purple-600 uppercase tracking-wide">Thời gian dừng TB/lần</p>
              <p className="text-4xl font-bold text-purple-600 mt-2">{metrics.avgDuration.toFixed(1)}<span className="text-lg">&apos;</span></p>
              <p className="text-xs text-gray-600 mt-1">phút mỗi lần dừng</p>
              <p className="text-xs text-purple-600 font-semibold mt-3">—Ôn định</p>
            </CardContent>
          </Card>

          {/* Card 4: Top Device */}
          <Card className="border-t-4 border-t-blue-500 shadow-sm border-l-0">
            <CardContent className="p-4">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wide">Máy dừng nhiều nhất</p>
              <p className="text-2xl font-bold text-blue-600 mt-2 truncate">{metrics.maxDevice.name}</p>
              <p className="text-xs text-gray-600 mt-1">{metrics.maxDevice.count} lần - {formatMinutesToHours(metrics.maxDevice.duration)}</p>
              <p className="text-xs text-blue-600 font-semibold mt-3">↑ Căn kiểm tra</p>
            </CardContent>
          </Card>

          {/* Card 5: Top Reason */}
          <Card className="border-t-4 border-t-green-500 shadow-sm border-l-0">
            <CardContent className="p-4">
              <p className="text-xs font-bold text-green-600 uppercase tracking-wide">Nguyên nhân hàng đầu</p>
              <p className="text-2xl font-bold text-orange-600 mt-2 truncate">{metrics.topReason.name}</p>
              <p className="text-xs text-gray-600 mt-1">{metrics.topReason.count} lần - {metrics.topReasonPercentage.toFixed(1)}%</p>
              <p className="text-xs text-orange-600 font-semibold mt-3">Ưu tiên xử lý</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-sm border-gray-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900">Xu Hướng Dừng Máy Theo Thời Gian</h3>
                  <p className="text-sm text-gray-600 mt-1">Số lần dừng & tổng thời gian dừng (phút)</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <RechartTooltip />
                  <Line type="monotone" dataKey={trendType === 'count' ? 'count' : 'duration'} stroke="#ef4444" dot={{ fill: '#ef4444', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-gray-100">
            <CardContent className="p-6">
              <h3 className="font-semibold text-gray-900 mb-6">Phân Bố Nguyên Nhân Dừng Máy</h3>
              <div className="flex items-center justify-center">
                <PieChart width={240} height={240}>
                  <Pie data={reasonDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="count" paddingAngle={2}>
                    {reasonDistribution.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
                <div className="ml-6 space-y-2 max-h-[240px] overflow-y-auto">
                  {reasonDistribution.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-sm text-gray-700">{item.name}</span>
                      </div>
                      <div className="flex gap-3 text-sm">
                        <span className="font-semibold text-gray-900">{item.count}</span>
                        <span className="text-gray-600 w-8 text-right">{item.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Device Chart */}
        <Card className="shadow-sm border-gray-100">
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-6">Thời Gian Dừng Theo Thiết Bị</h3>
            <div className="space-y-4">
              {deviceDowntime.map((device, idx) => {
                const maxDuration = deviceDowntime[0]?.duration || 1
                const barWidth = (device.duration / maxDuration) * 100
                const barColor = idx === 0 ? '#ef4444' : idx === 1 ? '#f87171' : '#f97316'

                return (
                  <div key={device.name}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900 w-32 truncate">{device.name}</span>
                      <div className="flex gap-6 text-sm">
                        <span className="font-bold text-red-600 w-12 text-right">{device.hours}h</span>
                        <span className="text-gray-600 w-12 text-right">{device.count} lần</span>
                        <span className="text-gray-600 w-12 text-right">{device.percentage}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${barWidth}%`, backgroundColor: barColor }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Pareto Chart */}
        <Card className="shadow-sm border-gray-100">
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-2">Biểu Đồ Pareto — Nguyên Nhân Dừng Máy</h3>
            <p className="text-sm text-gray-600 mb-6">Tập trung xử lý các nguyên nhân trong vùng 80% để giảm tối đa thời gian dừng</p>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={paretoData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <RechartTooltip />
                <Bar dataKey="duration" fill="#ef4444" />
                <Line type="monotone" dataKey="percentage" stroke="#000" strokeDasharray="5 5" yAxisId="right" />
                <YAxis yAxisId="right" orientation="right" fontSize={12} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Detail Table */}
        <Card className="shadow-sm border-gray-100">
          <CardContent className="p-0">
            <div className="p-6 border-b border-gray-100 bg-white rounded-t-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">Chi Tiết Thống Kê Dừng Máy Theo Nguyên Nhân & Thiết Bị</h3>
                  <p className="text-sm text-gray-600 mt-1">Click tiêu đề cột để sắp xếp - Đơn vị thời gian: phút</p>
                </div>
                <div className="text-sm text-gray-600">
                  Tổng: <span className="font-semibold">{metrics.totalCount} lần</span> - <span className="font-semibold">{metrics.totalDuration} phút</span>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-16 text-gray-700 font-semibold">Hạng</TableHead>
                  <TableHead className="text-gray-700 font-semibold">Nguyên Nhân</TableHead>
                  <TableHead className="text-gray-700 font-semibold">Thiết Bị</TableHead>
                  <TableHead className="text-center text-gray-700 font-semibold">Số Lần</TableHead>
                  <TableHead className="text-center text-gray-700 font-semibold">Tổng TG (phút)</TableHead>
                  <TableHead className="text-center text-gray-700 font-semibold">TB/Lần (phút)</TableHead>
                  <TableHead className="text-center text-gray-700 font-semibold">Mức Độ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.map((item) => (
                  <TableRow key={`${item.reason}-${item.device}`} className="hover:bg-orange-50/30">
                    <TableCell className="font-bold text-orange-600">#{item.rank}</TableCell>
                    <TableCell className="font-medium text-gray-900">{item.reason}</TableCell>
                    <TableCell>
                      <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                        {item.device}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                        {item.count} lần
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-red-100 text-red-700 border-red-200 font-semibold">
                        {item.duration} ph
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-purple-600 font-medium">{item.avg} ph</TableCell>
                    <TableCell className="text-center">
                      <Badge className={cn('font-medium border', item.severity.color, item.severity.bgColor, item.severity.borderColor)}>
                        {item.severity.level}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
