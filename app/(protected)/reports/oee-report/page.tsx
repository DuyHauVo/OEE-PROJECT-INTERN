"use client"

import { useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { cn } from "@/lib/utils"
import {
  toDateString,
  toEndOfLocalDayUtcIso,
  toStartOfLocalDayUtcIso,
} from "@/lib/date-utils"
import { useOeeReport } from "@/features/reports/hooks/useOeeReport"
import { useAssets } from "@/features/asset/hooks/useAssets"
import { Download, Printer, RefreshCw, TrendingUp } from "lucide-react"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
const ALL_EQUIPMENT = "all"

function oeeAssessmentLabel(oee: number): string {
  if (oee >= 85) return "Xuất sắc"
  if (oee >= 70) return "Trung bình"
  return "Cần cải thiện"
}

function availabilityTier(a: number) {
  if (a >= 88) return { text: "Tốt", className: "text-green-600" }
  if (a >= 75) return { text: "Bình thường", className: "text-yellow-600" }
  return { text: "Cần cải thiện", className: "text-red-600" }
}

function performanceTier(p: number) {
  if (p >= 88) return { text: "Tốt", className: "text-green-600" }
  if (p >= 75) return { text: "Bình thường", className: "text-yellow-600" }
  return { text: "Cần cải thiện", className: "text-red-600" }
}

function qualityTier(q: number) {
  if (q >= 97) return { text: "Xuất sắc", className: "text-green-600" }
  if (q >= 94) return { text: "Tốt", className: "text-green-600" }
  return { text: "Cần cải thiện", className: "text-amber-600" }
}

function trendLine(delta: number): { arrow: string; className: string; body: string } {
  const abs = Math.abs(delta).toFixed(1)
  if (delta > 0)
    return {
      arrow: "▲",
      className: "text-green-600",
      body: `+${abs}% so với kỳ liền trước`,
    }
  if (delta < 0)
    return {
      arrow: "▼",
      className: "text-red-600",
      body: `${abs}% so với kỳ liền trước`,
    }
  return {
    arrow: "—",
    className: "text-slate-500",
    body: "Không đổi so với kỳ liền trước",
  }
}

function defaultDateRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  return { fromDate: toDateString(start), toDate: toDateString(now) }
}

export default function OEEReportPage() {
  const queryClient = useQueryClient()
  const initial = useMemo(() => defaultDateRange(), [])
  const [filters, setFilters] = useState({
    fromDate: initial.fromDate,
    toDate: initial.toDate,
    equipmentId: ALL_EQUIPMENT,
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)

  const { data: assets = [], isLoading: assetsLoading } = useAssets()
  const assetsSorted = useMemo(
    () => [...assets].sort((a, b) => a.name.localeCompare(b.name, "vi")),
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

  const reportQuery = useOeeReport(apiParams)
  const report = reportQuery.data

  const periodLabel = useMemo(() => {
    return `${appliedFilters.fromDate} → ${appliedFilters.toDate}`
  }, [appliedFilters.fromDate, appliedFilters.toDate])

  const trendChartTitle = useMemo(() => {
    if (report?.dailyTrend?.length) {
      const last = report.dailyTrend[report.dailyTrend.length - 1]
      return `Xu Hướng OEE Theo Ngày — đến ${last.date}`
    }
    return "Xu Hướng OEE Theo Ngày"
  }, [report?.dailyTrend])

  const handleApply = () => setAppliedFilters({ ...filters })
  const handleReset = () => {
    const next = { ...defaultDateRange(), equipmentId: ALL_EQUIPMENT }
    setFilters(next)
    setAppliedFilters(next)
  }
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["reports", "oee-report"] })
  }

  if (reportQuery.isError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-destructive">
        <p>Không tải được báo cáo OEE.</p>
        <Button variant="outline" size="sm" onClick={handleRefresh}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (reportQuery.isLoading || !report) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Đang tải dữ liệu...
      </div>
    )
  }

  const { summary, deviceRows, dailyTrend } = report
  const aTier = availabilityTier(summary.availabilityAverage)
  const pTier = performanceTier(summary.performanceAverage)
  const qTier = qualityTier(summary.qualityAverage)
  const oeeTrend = trendLine(summary.oeeTrendVsPrevious)
  const aTrend = trendLine(summary.availabilityTrendVsPrevious)
  const pTrend = trendLine(summary.performanceTrendVsPrevious)
  const qTrend = trendLine(summary.qualityTrendVsPrevious)

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-slate-900">
              <TrendingUp className="h-8 w-8 text-orange-500" />
              Báo Cáo Chỉ Số OEE
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Phân tích Availability (A), Performance (P), Quality (Q) và OEE tổng
              hợp theo thiết bị
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              Excel
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              PDF
            </Button>
            <Button size="sm" className="gap-2 bg-orange-500 hover:bg-orange-600">
              <Printer className="h-4 w-4" />
              In báo cáo
            </Button>
          </div>
        </div>

        <Card className="border-slate-200 p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[200px] flex-1">
              <Label className="mb-2 block text-xs font-semibold text-slate-600">
                THIẾT BỊ
              </Label>
              <Select
                value={filters.equipmentId}
                onValueChange={(v) =>
                  setFilters({ ...filters, equipmentId: v })
                }
                disabled={assetsLoading}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue
                    placeholder={
                      assetsLoading ? "Đang tải thiết bị..." : "Chọn thiết bị"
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
            <div>
              <Label className="mb-2 block text-xs font-semibold text-slate-600">
                TỪ NGÀY
              </Label>
              <Input
                type="date"
                value={filters.fromDate}
                onChange={(e) =>
                  setFilters({ ...filters, fromDate: e.target.value })
                }
                className="h-9 w-[140px] text-sm"
              />
            </div>
            <div>
              <Label className="mb-2 block text-xs font-semibold text-slate-600">
                ĐẾN NGÀY
              </Label>
              <Input
                type="date"
                value={filters.toDate}
                onChange={(e) =>
                  setFilters({ ...filters, toDate: e.target.value })
                }
                className="h-9 w-[140px] text-sm"
              />
            </div>
            <Button
              className="h-9 bg-orange-500 px-6 hover:bg-orange-600"
              onClick={handleApply}
            >
              Lọc
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-4"
              type="button"
              onClick={handleReset}
            >
              Đặt lại
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-4"
              type="button"
              onClick={handleRefresh}
              title="Tải lại"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="border-t-4 border-t-orange-500 p-4">
            <div className="mb-1 text-xs font-semibold text-slate-600">
              OEE TRUNG BÌNH
            </div>
            <div className="text-3xl font-bold text-orange-500">
              {summary.oeeAverage.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500">{periodLabel}</div>
            <div className={cn("mt-1 text-xs font-medium", oeeTrend.className)}>
              <span>{oeeTrend.arrow}</span> {oeeTrend.body}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              {oeeAssessmentLabel(summary.oeeAverage)}
            </div>
          </Card>

          <Card className="border-t-4 border-t-blue-500 p-4">
            <div className="mb-1 text-xs font-semibold text-slate-600">
              MỨC ĐỘ SẴN SÀNG (A)
            </div>
            <div className="text-3xl font-bold text-blue-500">
              {summary.availabilityAverage.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500">Availability Rate</div>
            <div className={cn("mt-1 text-xs", aTrend.className)}>
              <span>{aTrend.arrow}</span> {aTrend.body}
            </div>
            <div className={cn("mt-1 text-xs font-medium", aTier.className)}>
              {aTier.text}
            </div>
          </Card>

          <Card className="border-t-4 border-t-green-500 p-4">
            <div className="mb-1 text-xs font-semibold text-slate-600">
              HIỆU SUẤT (P)
            </div>
            <div className="text-3xl font-bold text-green-500">
              {summary.performanceAverage.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500">Performance Rate</div>
            <div className={cn("mt-1 text-xs", pTrend.className)}>
              <span>{pTrend.arrow}</span> {pTrend.body}
            </div>
            <div className={cn("mt-1 text-xs font-medium", pTier.className)}>
              {pTier.text}
            </div>
          </Card>

          <Card className="border-t-4 border-t-purple-500 p-4">
            <div className="mb-1 text-xs font-semibold text-slate-600">
              CHẤT LƯỢNG (Q)
            </div>
            <div className="text-3xl font-bold text-purple-500">
              {summary.qualityAverage.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500">Quality Rate</div>
            <div className={cn("mt-1 text-xs", qTrend.className)}>
              <span>{qTrend.arrow}</span> {qTrend.body}
            </div>
            <div className={cn("mt-1 text-xs font-medium", qTier.className)}>
              {qTier.text}
            </div>
          </Card>

          <Card className="border-t-4 border-t-red-500 p-4">
            <div className="mb-1 text-xs font-semibold text-slate-600">
              MÁY OEE THẤP NHẤT
            </div>
            <div className="text-lg font-bold text-red-500">
              {summary.worstDevice?.device ?? "—"}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              OEE: {summary.worstDevice?.oee.toFixed(1) ?? "0"}%
            </div>
            <div className="mt-1 text-xs text-slate-600">
              A: {summary.worstDevice?.availability.toFixed(1) ?? "0"}% • P:{" "}
              {summary.worstDevice?.performance.toFixed(1) ?? "0"}%
            </div>
            <div className="mt-1 text-xs font-medium text-red-600">
              Ưu tiên xử lý
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <Card className="p-4">
            <h3 className="mb-4 font-semibold text-slate-900">
              Chỉ Số OEE Theo Thiết Bị
            </h3>
            {deviceRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Không có lô hoàn thành trong kỳ đã chọn.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={deviceRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="device"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    fontSize={12}
                  />
                  <YAxis domain={[0, 100]} />
                  <RechartTooltip formatter={(value) => `${value}%`} />
                  <Legend />
                  <Bar dataKey="oee" fill="#f97316" name="OEE" />
                  <Bar dataKey="availability" fill="#3b82f6" name="A" />
                  <Bar dataKey="performance" fill="#10b981" name="P" />
                  <Bar dataKey="quality" fill="#a855f7" name="Q" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">{trendChartTitle}</h3>
            <span className="text-xs text-slate-500">{periodLabel}</span>
          </div>
          {dailyTrend.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Chưa có điểm dữ liệu theo ngày trong kỳ.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 100]} />
                <RechartTooltip formatter={(value) => `${value}%`} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="oee"
                  stroke="#f97316"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="OEE"
                />
                <Line
                  type="monotone"
                  dataKey="availability"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  strokeDasharray="5 5"
                  name="A"
                />
                <Line
                  type="monotone"
                  dataKey="performance"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  strokeDasharray="5 5"
                  name="P"
                />
                <Line
                  type="monotone"
                  dataKey="quality"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  strokeDasharray="5 5"
                  name="Q"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              Chi Tiết OEE Từng Thiết Bị
            </h3>
            <span className="text-sm text-slate-500">
              Cập nhật {new Date().toLocaleDateString("vi-VN")}
            </span>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="font-semibold text-slate-600">
                    THIẾT BỊ
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    TỔNG GIỜ KH
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    A (%)
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    P (%)
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    Q (%)
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    OEE (%)
                  </TableHead>
                  <TableHead className="text-right font-semibold text-slate-600">
                    TG TỔN THẤT (H)
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    ĐÁNH GIÁ
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deviceRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-8 text-center text-muted-foreground"
                    >
                      Không có lô hoàn thành trong kỳ đã chọn.
                    </TableCell>
                  </TableRow>
                ) : null}
                {deviceRows.map((row) => (
                  <TableRow
                    key={row.assetId}
                    className="border-b border-slate-200 hover:bg-slate-50"
                  >
                    <TableCell className="font-medium text-slate-900">
                      {row.device}
                    </TableCell>
                    <TableCell className="text-right text-slate-600">
                      {row.totalHours}h
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="ml-auto w-24">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-blue-500"
                            style={{ width: `${row.availability}%` }}
                          />
                        </div>
                        <div className="mt-1 text-sm font-semibold text-blue-600">
                          {row.availability.toFixed(1)}%
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="ml-auto w-24">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-green-500"
                            style={{ width: `${row.performance}%` }}
                          />
                        </div>
                        <div className="mt-1 text-sm font-semibold text-green-600">
                          {row.performance.toFixed(1)}%
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="ml-auto w-24">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-purple-500"
                            style={{ width: `${row.quality}%` }}
                          />
                        </div>
                        <div className="mt-1 text-sm font-semibold text-purple-600">
                          {row.quality.toFixed(1)}%
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-orange-600">
                      {row.oee.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right text-slate-600">
                      {row.downtime.toFixed(1)}h
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs",
                          row.assessment === "Trung bình" &&
                            "border-amber-200 bg-amber-50 text-amber-700",
                          row.assessment === "Cần cải thiện" &&
                            "border-red-200 bg-red-50 text-red-700",
                          row.assessment === "Xuất sắc" &&
                            "border-green-200 bg-green-50 text-green-700",
                        )}
                      >
                        {row.assessment}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </>
  )
}
