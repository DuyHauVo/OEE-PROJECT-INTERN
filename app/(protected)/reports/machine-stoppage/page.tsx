'use client'

import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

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
import {
  toDateString,
  toEndOfLocalDayUtcIso,
  toStartOfLocalDayUtcIso,
} from '@/lib/date-utils'
import { useMachineStoppageReport } from '@/features/reports/hooks/useMachineStoppageReport'
import { useAssets } from '@/features/asset/hooks/useAssets'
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
  ComposedChart,
  Bar,
  Legend,
} from 'recharts'
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react'

const ALL_EQUIPMENT = 'all'

function defaultDateRange() {
  const now = new Date()
  return { fromDate: toDateString(now), toDate: toDateString(now) }
}

function formatMinutesToTime(minutes: number) {
  const m = Math.max(0, Math.floor(minutes))
  const hours = Math.floor(m / 60)
  const mins = m % 60
  return `${hours}:${mins.toString().padStart(2, '0')}`
}

function formatMinutesToHours(minutes: number) {
  return `${(minutes / 60).toFixed(1)}h`
}

function signedIntText(delta: number): string {
  if (delta === 0) return 'Không đổi so với kỳ liền trước'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta} lần so với kỳ liền trước`
}

function signedHoursText(deltaMin: number): string {
  if (deltaMin === 0) return 'Không đổi so với kỳ liền trước'
  const h = (deltaMin / 60).toFixed(1)
  const sign = deltaMin > 0 ? '+' : ''
  return `${sign}${h} giờ so với kỳ liền trước`
}

function signedAvgText(delta: number): string {
  if (delta === 0) return 'Ổn định so với kỳ liền trước'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta.toFixed(1)} phút/lần so với kỳ liền trước`
}

function severityForDuration(totalMinutes: number) {
  if (totalMinutes > 300) {
    return {
      level: 'Nghiêm trọng',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
    }
  }
  if (totalMinutes > 150) {
    return {
      level: 'Cần chú ý',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    }
  }
  return {
    level: 'Bình thường',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
  }
}

export default function MachineStoppagePage() {
  const queryClient = useQueryClient()
  const initial = useMemo(() => defaultDateRange(), [])
  const [filters, setFilters] = useState({
    fromDate: initial.fromDate,
    toDate: initial.toDate,
    equipmentId: ALL_EQUIPMENT,
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [trendType, setTrendType] = useState<'count' | 'duration'>('duration')

  const { data: assets = [], isLoading: assetsLoading } = useAssets()
  const assetsSorted = useMemo(
    () => [...assets].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [assets],
  )

  const apiParams = useMemo(() => {
    if (!appliedFilters.fromDate || !appliedFilters.toDate) return null
    const start = new Date(`${appliedFilters.fromDate}T12:00:00`)
    const end = new Date(`${appliedFilters.toDate}T12:00:00`)
    return {
      startDate: toStartOfLocalDayUtcIso(start),
      endDate: toEndOfLocalDayUtcIso(end),
      assetId:
        appliedFilters.equipmentId === ALL_EQUIPMENT
          ? undefined
          : appliedFilters.equipmentId,
    }
  }, [appliedFilters])

  const reportQuery = useMachineStoppageReport(apiParams)
  const data = reportQuery.data

  const handleApply = () => setAppliedFilters({ ...filters })
  const handleReset = () => {
    const next = { ...defaultDateRange(), equipmentId: ALL_EQUIPMENT }
    setFilters(next)
    setAppliedFilters(next)
  }
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['reports', 'machine-stoppage'] })
  }

  if (reportQuery.isError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-destructive">
        <p>Không tải được báo cáo dừng máy.</p>
        <Button variant="outline" size="sm" onClick={handleRefresh}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (reportQuery.isLoading || !data) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Đang tải dữ liệu...
      </div>
    )
  }

  const { summary, dailyTrend, reasonDistribution, deviceDowntime, paretoData, detailTable } =
    data
  const stopsTrendCls =
    summary.stopsTrend > 0
      ? 'text-orange-600'
      : summary.stopsTrend < 0
        ? 'text-green-600'
        : 'text-gray-600'
  const durTrendCls =
    summary.durationTrend > 0
      ? 'text-red-600'
      : summary.durationTrend < 0
        ? 'text-green-600'
        : 'text-gray-600'
  const avgTrendCls =
    summary.avgTrend > 0
      ? 'text-purple-600'
      : summary.avgTrend < 0
        ? 'text-green-600'
        : 'text-gray-600'

  return (
    <>
      <div className="space-y-6 pb-8">
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-red-100">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Báo Cáo Thống Kê & Phân Tích Dừng Máy
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Phân tích tần suất, thời gian và nguyên nhân dừng máy theo thiết bị
                </p>
              </div>
            </div>
            <div className="flex flex-shrink-0 gap-3">
              <Button variant="outline" size="sm" className="gap-2">
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <FileText className="h-4 w-4" />
                PDF
              </Button>
              <Button size="sm" className="gap-2 bg-orange-500 hover:bg-orange-600">
                <Printer className="h-4 w-4" />
                In báo cáo
              </Button>
            </div>
          </div>
        </div>

        <Card className="border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-700">
                  Từ ngày
                </label>
                <Input
                  type="date"
                  value={filters.fromDate}
                  onChange={(e) => {
                    const newFromDate = e.target.value
                    setFilters((prev) => ({
                      ...prev,
                      fromDate: newFromDate,
                      ...(prev.equipmentId === ALL_EQUIPMENT ? { toDate: newFromDate } : {}),
                    }))
                  }}
                  className="h-10 w-40"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-700">
                  Đến ngày
                </label>
                <Input
                  type="date"
                  value={filters.toDate}
                  onChange={(e) =>
                    setFilters({ ...filters, toDate: e.target.value })
                  }
                  disabled={filters.equipmentId === ALL_EQUIPMENT}
                  className="h-10 w-40"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-700">
                  Thiết bị
                </label>
                <Select
                  value={filters.equipmentId}
                  onValueChange={(v) => {
                    setFilters((prev) => ({
                      ...prev,
                      equipmentId: v,
                      ...(v === ALL_EQUIPMENT ? { toDate: prev.fromDate } : {}),
                    }))
                  }}
                  disabled={assetsLoading}
                >
                  <SelectTrigger className="h-10 w-48">
                    <SelectValue
                      placeholder={
                        assetsLoading ? 'Đang tải...' : 'Chọn thiết bị'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_EQUIPMENT}>Tất cả thiết bị</SelectItem>
                    {assetsSorted.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code ? `${a.name} (${a.code})` : a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                className="h-10 gap-2 bg-orange-500 hover:bg-orange-600"
                onClick={handleApply}
              >
                <Search className="h-4 w-4" />
                Lọc
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  handleReset()
                  handleRefresh()
                }}
                className="h-10 gap-2"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                type="button"
                className="h-10"
                onClick={handleRefresh}
                title="Tải lại"
              >
                Tải lại
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="border-l-0 border-t-4 border-t-orange-500 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-orange-600">
                Tổng lần dừng máy
              </p>
              <p className="mt-2 text-4xl font-bold text-orange-600">
                {summary.totalStops}
              </p>
              <p className="mt-1 text-xs text-gray-600">sự kiện trong kỳ</p>
              <p className={cn('mt-3 text-xs font-semibold', stopsTrendCls)}>
                {signedIntText(summary.stopsTrend)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-0 border-t-4 border-t-red-500 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-red-600">
                Tổng thời gian dừng
              </p>
              <p className="mt-2 text-4xl font-bold text-red-600">
                {formatMinutesToTime(summary.totalDurationMin)}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                giờ:phút — {summary.totalDurationMin} phút
              </p>
              <p className={cn('mt-3 text-xs font-semibold', durTrendCls)}>
                {signedHoursText(summary.durationTrend)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-0 border-t-4 border-t-purple-500 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-purple-600">
                Thời gian dừng TB/lần
              </p>
              <p className="mt-2 text-4xl font-bold text-purple-600">
                {summary.avgDurationMin.toFixed(1)}
                <span className="text-lg">&apos;</span>
              </p>
              <p className="mt-1 text-xs text-gray-600">phút mỗi lần dừng</p>
              <p className={cn('mt-3 text-xs font-semibold', avgTrendCls)}>
                {signedAvgText(summary.avgTrend)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-0 border-t-4 border-t-blue-500 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                Máy dừng nhiều nhất
              </p>
              <p className="mt-2 truncate text-2xl font-bold text-blue-600">
                {summary.topDevice.name}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                {summary.topDevice.count} lần —{' '}
                {formatMinutesToHours(summary.topDevice.duration)}
              </p>
              <p className="mt-3 text-xs font-semibold text-blue-600">
                Cần kiểm tra
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-0 border-t-4 border-t-green-500 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-green-600">
                Nguyên nhân hàng đầu
              </p>
              <p className="mt-2 truncate text-2xl font-bold text-orange-600">
                {summary.topReason.name}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                {summary.topReason.count} lần —{' '}
                {summary.topReason.percentage.toFixed(1)}%
              </p>
              <p className="mt-3 text-xs font-semibold text-orange-600">
                Ưu tiên xử lý
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="border-gray-100 shadow-sm">
            <CardContent className="p-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Xu Hướng Dừng Máy Theo Thời Gian
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Số lần dừng & tổng thời gian dừng (phút)
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant={trendType === 'duration' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTrendType('duration')}
                  >
                    Thời gian
                  </Button>
                  <Button
                    type="button"
                    variant={trendType === 'count' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTrendType('count')}
                  >
                    Số lần
                  </Button>
                </div>
              </div>
              {dailyTrend.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có dữ liệu theo ngày trong kỳ.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <RechartTooltip />
                    <Line
                      type="monotone"
                      dataKey={trendType === 'count' ? 'count' : 'duration'}
                      stroke="#ef4444"
                      dot={{ fill: '#ef4444', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm">
            <CardContent className="p-6">
              <h3 className="mb-6 font-semibold text-gray-900">
                Phân Bố Nguyên Nhân Dừng Máy
              </h3>
              {reasonDistribution.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có sự kiện dừng trong kỳ.
                </p>
              ) : (
                <div className="flex items-center justify-center">
                  <PieChart width={240} height={240}>
                    <Pie
                      data={reasonDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      dataKey="count"
                      paddingAngle={2}
                      nameKey="name"
                    >
                      {reasonDistribution.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                  <div className="ml-6 max-h-[240px] space-y-2 overflow-y-auto">
                    {reasonDistribution.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-sm text-gray-700">{item.name}</span>
                        </div>
                        <div className="flex gap-3 text-sm">
                          <span className="font-semibold text-gray-900">
                            {item.count}
                          </span>
                          <span className="w-10 text-right text-gray-600">
                            {Number(item.percentage).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-gray-100 shadow-sm">
          <CardContent className="p-6">
            <h3 className="mb-6 font-semibold text-gray-900">
              Thời Gian Dừng Theo Thiết Bị
            </h3>
            <div className="space-y-4">
              {deviceDowntime.length === 0 ? (
                <p className="text-sm text-muted-foreground">Không có dữ liệu.</p>
              ) : (
                deviceDowntime.map((device, idx) => {
                  const maxDuration = deviceDowntime[0]?.duration || 1
                  const barWidth = (device.duration / maxDuration) * 100
                  const barColor =
                    idx === 0 ? '#ef4444' : idx === 1 ? '#f87171' : '#f97316'

                  return (
                    <div key={device.name}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="w-32 truncate font-medium text-gray-900">
                          {device.name}
                        </span>
                        <div className="flex gap-6 text-sm">
                          <span className="w-12 text-right font-bold text-red-600">
                            {device.hours}h
                          </span>
                          <span className="w-12 text-right text-gray-600">
                            {device.count} lần
                          </span>
                          <span className="w-12 text-right text-gray-600">
                            {device.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-100 shadow-sm">
          <CardContent className="p-6">
            <h3 className="mb-2 font-semibold text-gray-900">
              Biểu Đồ Pareto — Nguyên Nhân Dừng Máy
            </h3>
            <p className="mb-6 text-sm text-gray-600">
              Tập trung xử lý các nguyên nhân trong vùng 80% để giảm tối đa thời gian
              dừng
            </p>
            {paretoData.length === 0 ? (
              <p className="text-sm text-muted-foreground">Không có dữ liệu.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={paretoData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis
                    yAxisId="left"
                    fontSize={12}
                    label={{
                      value: 'Phút',
                      angle: -90,
                      position: 'insideLeft',
                    }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    fontSize={12}
                    label={{
                      value: '% tích lũy',
                      angle: 90,
                      position: 'insideRight',
                    }}
                  />
                  <RechartTooltip
                    formatter={(value, name) =>
                      name === 'percentage' ? `${value}%` : `${value} phút`
                    }
                  />
                  <Legend />
                  <Bar
                    yAxisId="left"
                    dataKey="duration"
                    fill="#ef4444"
                    name="Thời gian (phút)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="percentage"
                    stroke="#111827"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3 }}
                    name="% tích lũy"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-gray-100 shadow-sm">
          <CardContent className="p-0">
            <div className="rounded-t-xl border-b border-gray-100 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Chi Tiết Thống Kê Dừng Máy Theo Nguyên Nhân & Thiết Bị
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Đơn vị thời gian: phút
                  </p>
                </div>
                <div className="text-sm text-gray-600">
                  Tổng:{' '}
                  <span className="font-semibold">{summary.totalStops} lần</span> —{' '}
                  <span className="font-semibold">
                    {summary.totalDurationMin} phút
                  </span>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-16 font-semibold text-gray-700">
                      Hạng
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Nguyên Nhân
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Thiết Bị
                    </TableHead>
                    <TableHead className="text-center font-semibold text-gray-700">
                      Số Lần
                    </TableHead>
                    <TableHead className="text-center font-semibold text-gray-700">
                      Tổng TG (phút)
                    </TableHead>
                    <TableHead className="text-center font-semibold text-gray-700">
                      TB/Lần (phút)
                    </TableHead>
                    <TableHead className="text-center font-semibold text-gray-700">
                      Mức Độ
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailTable.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-8 text-center text-muted-foreground"
                      >
                        Không có dữ liệu trong kỳ đã chọn.
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {detailTable.map((item) => {
                    const sev = severityForDuration(item.duration)
                    return (
                      <TableRow
                        key={`${item.reason}-${item.device}-${item.rank}`}
                        className="hover:bg-orange-50/30"
                      >
                        <TableCell className="font-bold text-orange-600">
                          #{item.rank}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900">
                          {item.reason}
                        </TableCell>
                        <TableCell>
                          <Badge className="border-blue-200 bg-blue-100 text-blue-700">
                            {item.device}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="border-amber-200 bg-amber-100 text-amber-700">
                            {item.count} lần
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="border-red-200 bg-red-100 font-semibold text-red-700">
                            {item.duration} ph
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center font-medium text-purple-600">
                          {item.avg} ph
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            className={cn(
                              'border font-medium',
                              sev.color,
                              sev.bgColor,
                              sev.borderColor,
                            )}
                          >
                            {sev.level}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
