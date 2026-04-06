"use client"

import { useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  toDateString,
  toEndOfLocalDayUtcIso,
  toStartOfLocalDayUtcIso,
} from "@/lib/date-utils"
import { useNgStatisticsReport } from "@/features/reports/hooks/useNgStatisticsReport"
import { aggregateDailyToWeeks } from "@/features/reports/utils/ng-chart-helpers"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import {
  Search,
  RefreshCw,
  TrendingUp,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  Download,
  FileText,
} from "lucide-react"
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
} from "recharts"

function defaultDateRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  return { fromDate: toDateString(start), toDate: toDateString(now) }
}

export default function NGStatisticsPage() {
  const queryClient = useQueryClient()
  const { data: products = [] } = useProducts()
  const initial = useMemo(() => defaultDateRange(), [])
  const [filters, setFilters] = useState({
    fromDate: initial.fromDate,
    toDate: initial.toDate,
    productId: "all",
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [viewMode, setViewMode] = useState<"day" | "week">("day")

  const apiParams = useMemo(() => {
    if (!appliedFilters.fromDate || !appliedFilters.toDate) return null
    const start = new Date(
      appliedFilters.fromDate + "T12:00:00",
    )
    const end = new Date(appliedFilters.toDate + "T12:00:00")
    return {
      startDate: toStartOfLocalDayUtcIso(start),
      endDate: toEndOfLocalDayUtcIso(end),
      productId:
        appliedFilters.productId === "all"
          ? undefined
          : appliedFilters.productId,
    }
  }, [appliedFilters])

  const reportQuery = useNgStatisticsReport(apiParams)
  const ngStatistics = reportQuery.data

  const lineChartData = useMemo(() => {
    if (!ngStatistics?.dailyData?.length) return []
    if (viewMode === "day") {
      return ngStatistics.dailyData.map(({ date, count }) => ({ date, count }))
    }
    return aggregateDailyToWeeks(ngStatistics.dailyData)
  }, [ngStatistics?.dailyData, viewMode])

  const reasonColorMap = useMemo(() => {
    const m = new Map<string, string>()
    ngStatistics?.reasonBreakdown.forEach((r) => m.set(r.name, r.color))
    return m
  }, [ngStatistics?.reasonBreakdown])

  const reasonKeys = ngStatistics?.reasonKeys ?? []

  const periodSubtitle = useMemo(() => {
    const from = appliedFilters.fromDate
    const to = appliedFilters.toDate
    if (!from || !to) return ""
    return `${from} → ${to}`
  }, [appliedFilters.fromDate, appliedFilters.toDate])

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters })
  }

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["reports", "ng-statistics"] })
  }

  if (reportQuery.isError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-destructive">
        <p>Không tải được báo cáo NG.</p>
        <Button variant="outline" size="sm" onClick={handleRefresh}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (reportQuery.isLoading || !ngStatistics) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Đang tải dữ liệu...
      </div>
    )
  }

  const totalOutStr = ngStatistics.totalOutput.toLocaleString("vi-VN")

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-start justify-between rounded-lg border border-red-200 bg-gradient-to-r from-red-50 to-orange-50 p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-red-100 p-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Báo Cáo Thống Kê Lỗi NG
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Phân tích số lượng và nguyên nhân sản phẩm không đạt chất lượng
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <FileText className="h-4 w-4" />
              Excel
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <FileText className="h-4 w-4" />
              PDF
            </Button>
            <Button className="gap-2 bg-orange-600 text-white hover:bg-orange-700">
              <Download className="h-4 w-4" />
              In báo cáo
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              TỪ NGÀY
            </span>
            <Input
              type="date"
              value={filters.fromDate}
              onChange={(e) =>
                setFilters({ ...filters, fromDate: e.target.value })
              }
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              ĐẾN NGÀY
            </span>
            <Input
              type="date"
              value={filters.toDate}
              onChange={(e) =>
                setFilters({ ...filters, toDate: e.target.value })
              }
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              SẢN PHẨM
            </span>
            <Select
              value={filters.productId}
              onValueChange={(v) => setFilters({ ...filters, productId: v })}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Tất cả sản phẩm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả sản phẩm</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="bg-primary" onClick={handleApplyFilters}>
            <Search className="mr-2 h-4 w-4" />
            Lọc
          </Button>
          <Button variant="outline" type="button" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <Card className="border-t-status-stopped border-t-4 p-4">
            <div className="mb-2 text-xs font-medium text-muted-foreground">
              TỔNG SỐ LƯỢNG NG
            </div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-4xl font-bold text-status-stopped">
                  {ngStatistics.totalNG}
                </div>
                <div className="text-sm text-muted-foreground">
                  sản phẩm không đạt
                </div>
              </div>
              <TrendingUp className="h-12 w-12 text-status-stopped/30" />
            </div>
            <div
              className={cn(
                "mt-2 flex items-center gap-1 text-sm",
                ngStatistics.ngTrend >= 0
                  ? "text-status-stopped"
                  : "text-green-600",
              )}
            >
              {ngStatistics.ngTrend >= 0 ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span>
                {ngStatistics.ngTrend >= 0 ? "+" : ""}
                {ngStatistics.ngTrend} so với kỳ liền trước (cùng độ dài)
              </span>
            </div>
          </Card>

          <Card className="border-t-status-idle border-t-4 p-4">
            <div className="mb-2 text-xs font-medium text-muted-foreground">
              TỈ LỆ NG TRUNG BÌNH
            </div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-4xl font-bold text-status-idle">
                  {ngStatistics.ngRate.toFixed(2)}%
                </div>
                <div className="text-sm text-muted-foreground">
                  trên tổng sản lượng {totalOutStr}
                </div>
              </div>
              <TrendingUp className="h-12 w-12 text-status-idle/30" />
            </div>
            <div
              className={cn(
                "mt-2 flex items-center gap-1 text-sm",
                ngStatistics.rateTrend >= 0
                  ? "text-status-idle"
                  : "text-green-600",
              )}
            >
              {ngStatistics.rateTrend >= 0 ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span>
                {ngStatistics.rateTrend >= 0 ? "+" : ""}
                {ngStatistics.rateTrend.toFixed(2)} điểm % so với kỳ liền trước
              </span>
            </div>
          </Card>

          <Card className="border-t-primary border-t-4 p-4">
            <div className="mb-2 text-xs font-medium text-muted-foreground">
              MÁY CÓ NG CAO NHẤT
            </div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-primary">
                  {ngStatistics.topMachine.name}
                </div>
                <div className="text-sm text-muted-foreground">
                  {ngStatistics.topMachine.count} sản phẩm — tỉ lệ{" "}
                  {ngStatistics.topMachine.rate.toFixed(2)}% / tổng sản lượng
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1 text-sm text-status-stopped">
              <ChevronUp className="h-4 w-4" />
              <span>Cần kiểm tra</span>
            </div>
          </Card>

          <Card className="border-t-oee-poor border-t-4 p-4">
            <div className="mb-2 text-xs font-medium text-muted-foreground">
              NGUYÊN NHÂN PHỔ BIẾN NHẤT
            </div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-oee-poor">
                  {ngStatistics.topReason.name}
                </div>
                <div className="text-sm text-muted-foreground">
                  {ngStatistics.topReason.count} sản phẩm —{" "}
                  {ngStatistics.topReason.percentage}% tổng NG
                </div>
              </div>
            </div>
            <div className="mt-2">
              <span className="rounded bg-primary/15 px-2 py-1 text-xs text-primary">
                Tập trung xử lý
              </span>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Card className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  Xu Hướng Số Lượng NG Theo Ngày
                </h3>
                <p className="text-sm text-muted-foreground">
                  {periodSubtitle} — Tổng: {ngStatistics.totalNG} SP NG
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant={viewMode === "day" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("day")}
                >
                  Ngày
                </Button>
                <Button
                  variant={viewMode === "week" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("week")}
                >
                  Tuần
                </Button>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis fontSize={12} />
                <RechartTooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: "#ef4444", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Phân Bổ Nguyên Nhân NG</h3>
                <p className="text-sm text-muted-foreground">
                  Tỉ lệ % theo từng loại lỗi
                </p>
              </div>
              <span className="text-sm font-medium text-primary">
                {ngStatistics.reasonBreakdown.length} loại lỗi
              </span>
            </div>
            <div className="flex items-center gap-8">
              {ngStatistics.reasonBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có bản ghi NG chi tiết trong kỳ đã chọn.
                </p>
              ) : (
                <>
                  <div className="flex-shrink-0">
                    <PieChart width={240} height={240}>
                      <Pie
                        data={ngStatistics.reasonBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        dataKey="count"
                        nameKey="name"
                      >
                        {ngStatistics.reasonBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <text
                        x="50%"
                        y="50%"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        <tspan
                          x="50%"
                          dy="-0.5em"
                          fontSize="24"
                          fontWeight="bold"
                        >
                          {ngStatistics.totalNG}
                        </tspan>
                        <tspan x="50%" dy="1.5em" fontSize="12" fill="#6b7280">
                          TỔNG NG
                        </tspan>
                      </text>
                    </PieChart>
                  </div>
                  <div className="flex-1 space-y-2">
                    {ngStatistics.reasonBreakdown.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-medium">{item.count}</span>
                          <span className="text-muted-foreground">
                            {item.percentage}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold">Số Lượng NG Theo Thiết Bị</h3>
              <p className="text-sm text-muted-foreground">
                So sánh các thiết bị
              </p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={ngStatistics.equipmentData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 100 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" fontSize={12} />
                <YAxis type="category" dataKey="name" fontSize={12} width={95} />
                <RechartTooltip formatter={(value) => `${value} sản phẩm`} />
                <Bar dataKey="count" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold">Nguyên Nhân NG Theo Máy</h3>
              <p className="text-sm text-muted-foreground">
                Phân bổ theo từng loại lỗi
              </p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ngStatistics.equipmentReasonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="equipment" fontSize={12} />
                <YAxis fontSize={12} />
                <RechartTooltip />
                <Legend fontSize={12} />
                {reasonKeys.map((key) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    stackId="a"
                    fill={reasonColorMap.get(key) ?? "#94a3b8"}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="p-4">
          <div className="mb-4">
            <h3 className="font-semibold">Biểu Đồ Pareto - Nguyên Nhân NG</h3>
            <p className="text-sm text-muted-foreground">
              Nguyên nhân chính gây lỗi (80/20 rule)
            </p>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={ngStatistics.paretoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="reason" fontSize={12} />
              <YAxis
                yAxisId="left"
                fontSize={12}
                label={{
                  value: "Số lượng NG",
                  angle: -90,
                  position: "insideLeft",
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                fontSize={12}
                label={{
                  value: "% Tích lũy",
                  angle: 90,
                  position: "insideRight",
                }}
              />
              <RechartTooltip
                formatter={(value, name) =>
                  name === "percentage" ? `${value}%` : `${value} sản phẩm`
                }
              />
              <Bar
                yAxisId="left"
                dataKey="count"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="percentage"
                stroke="#1f2937"
                strokeWidth={2}
                dot={{ fill: "#1f2937", r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">
                Chi Tiết Thống Kê Theo Nguyên Nhân & Thiết Bị
              </h3>
              <p className="text-sm text-muted-foreground">
                Danh sách chi tiết lỗi sản phẩm
              </p>
            </div>
            <span className="text-sm font-medium text-primary">
              Tổng: {ngStatistics.detailTable.length} dòng
            </span>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="text-center font-semibold">HẠNG</TableHead>
                  <TableHead className="font-semibold">NGUYÊN NHÂN</TableHead>
                  <TableHead className="font-semibold">THIẾT BỊ</TableHead>
                  <TableHead className="text-right font-semibold">
                    SỐ LƯỢNG NG
                  </TableHead>
                  <TableHead className="text-right font-semibold">
                    TỈ LỆ (%)
                  </TableHead>
                  <TableHead className="text-right font-semibold">
                    % TÍCH LŨY
                  </TableHead>
                  <TableHead className="text-center font-semibold">
                    MỨC ĐỘ
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ngStatistics.detailTable.map((item, idx) => (
                  <TableRow key={`${item.reason}-${item.equipment}-${idx}`} className="hover:bg-slate-50">
                    <TableCell className="text-center font-bold text-primary">
                      #{idx + 1}
                    </TableCell>
                    <TableCell>{item.reason}</TableCell>
                    <TableCell>
                      <span className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                        {item.equipment}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-end gap-3">
                              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-gray-200">
                                <div
                                  className="h-full rounded-full bg-red-600 transition-all duration-500"
                                  style={{ width: `${item.percentage}%` }}
                                />
                              </div>
                              <span className="w-12 text-right font-semibold text-red-600">
                                {item.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>
                              {item.quantity} lỗi - {item.percentage.toFixed(1)}%
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-blue-600">
                      {item.cumulative.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-center">
                      <span
                        className={cn(
                          "rounded px-2 py-1 text-xs font-medium",
                          item.cumulative <= 80
                            ? "bg-red-50 text-red-700"
                            : item.cumulative <= 95
                              ? "bg-amber-50 text-amber-700"
                              : "bg-green-50 text-green-700",
                        )}
                      >
                        {item.cumulative <= 80
                          ? "Cao"
                          : item.cumulative <= 95
                            ? "Trung bình"
                            : "Thấp"}
                      </span>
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
