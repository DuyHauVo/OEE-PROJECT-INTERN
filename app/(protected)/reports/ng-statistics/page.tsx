"use client"

import { useState, useMemo } from "react"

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
import { useNgStatisticsMock } from "@/features/reports/hooks/useReportsMock"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import { Search, RefreshCw, TrendingUp, AlertTriangle, ChevronUp, ChevronDown, AlertCircle, Download, FileText } from "lucide-react"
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

export default function NGStatisticsPage() {
  const { data: ngStatistics } = useNgStatisticsMock()
  const { data: products = [] } = useProducts()
  const [filters, setFilters] = useState({
    fromDate: "2025-02-01",
    toDate: "2025-02-26",
    productId: "all",
  })
  const [viewMode, setViewMode] = useState<"day" | "week">("day")

  if (!ngStatistics) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Đang tải dữ liệu...
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between bg-gradient-to-r from-red-50 to-orange-50 p-6 rounded-lg border border-red-200">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Báo Cáo Thống Kê Lỗi NG</h1>
              <p className="text-sm text-gray-600 mt-1">Phân tích số lượng và nguyên nhân sản phẩm không đạt chất lượng</p>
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
            <Button className="bg-orange-600 hover:bg-orange-700 text-white gap-2">
              <Download className="h-4 w-4" />
              In báo cáo
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">TỪ NGÀY</span>
            <Input
              type="date"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">ĐẾN NGÀY</span>
            <Input
              type="date"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">SẢN PHẨM</span>
            <Select value={filters.productId} onValueChange={(v) => setFilters({ ...filters, productId: v })}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Tất cả sản phẩm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả sản phẩm</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="bg-primary">
            <Search className="h-4 w-4 mr-2" />
            Lọc
          </Button>
          <Button variant="outline">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4">
          {/* Total NG */}
          <Card className="p-4 border-t-4 border-t-status-stopped">
            <div className="text-xs text-muted-foreground font-medium mb-2">TỔNG SỐ LƯỢNG NG</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-4xl font-bold text-status-stopped">{ngStatistics.totalNG}</div>
                <div className="text-sm text-muted-foreground">sản phẩm không đạt</div>
              </div>
              <TrendingUp className="h-12 w-12 text-status-stopped/30" />
            </div>
            <div className="flex items-center gap-1 mt-2 text-status-stopped text-sm">
              <ChevronUp className="h-4 w-4" />
              <span>+{ngStatistics.ngTrend} so với tháng trước</span>
            </div>
          </Card>

          {/* NG Rate */}
          <Card className="p-4 border-t-4 border-t-status-idle">
            <div className="text-xs text-muted-foreground font-medium mb-2">TỈ LỆ NG TRUNG BÌNH</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-4xl font-bold text-status-idle">{ngStatistics.ngRate.toFixed(2)}%</div>
                <div className="text-sm text-muted-foreground">trên tổng sản lượng 17,900</div>
              </div>
              <TrendingUp className="h-12 w-12 text-status-idle/30" />
            </div>
            <div className="flex items-center gap-1 mt-2 text-status-idle text-sm">
              <ChevronUp className="h-4 w-4" />
              <span>+{ngStatistics.rateTrend}% so với tháng trước</span>
            </div>
          </Card>

          {/* Top Machine */}
          <Card className="p-4 border-t-4 border-t-primary">
            <div className="text-xs text-muted-foreground font-medium mb-2">MÁY CÓ NG CAO NHẤT</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-primary">{ngStatistics.topMachine.name}</div>
                <div className="text-sm text-muted-foreground">{ngStatistics.topMachine.count} sản phẩm - tỉ lệ {ngStatistics.topMachine.rate}%</div>
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2 text-status-stopped text-sm">
              <ChevronUp className="h-4 w-4" />
              <span>Cần kiểm tra</span>
            </div>
          </Card>

          {/* Top Reason */}
          <Card className="p-4 border-t-4 border-t-oee-poor">
            <div className="text-xs text-muted-foreground font-medium mb-2">NGUYÊN NHÂN PHỔ BIẾN NHẤT</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-oee-poor">{ngStatistics.topReason.name}</div>
                <div className="text-sm text-muted-foreground">{ngStatistics.topReason.count} sản phẩm - {ngStatistics.topReason.percentage}% tổng NG</div>
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xs px-2 py-1 bg-primary/15 text-primary rounded">Tập trung xử lý</span>
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-2 gap-6">
          {/* Line Chart */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">Xu Hướng Số Lượng NG Theo Ngày</h3>
                <p className="text-sm text-muted-foreground">Tháng 02/2025 - Tổng: 247 SP NG</p>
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
              <LineChart data={ngStatistics.dailyData}>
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

          {/* Pie Chart */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">Phân Bổ Nguyên Nhân NG</h3>
                <p className="text-sm text-muted-foreground">Tỉ lệ % theo từng loại lỗi</p>
              </div>
              <span className="text-sm text-primary font-medium">{ngStatistics.reasonBreakdown.length} loại lỗi</span>
            </div>
            <div className="flex items-center gap-8">
              <div className="flex-shrink-0">
                <PieChart width={240} height={240}>
                  <Pie
                    data={ngStatistics.reasonBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="count"
                  >
                    {ngStatistics.reasonBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                    <tspan x="50%" dy="-0.5em" fontSize="24" fontWeight="bold">{ngStatistics.totalNG}</tspan>
                    <tspan x="50%" dy="1.5em" fontSize="12" fill="#6b7280">TỔNG NG</tspan>
                  </text>
                </PieChart>
              </div>
              <div className="flex-1 space-y-2">
                {ngStatistics.reasonBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span>{item.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-medium">{item.count}</span>
                      <span className="text-muted-foreground">{item.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Additional Analytics Charts */}
        <div className="grid grid-cols-2 gap-6">
          {/* NG by Equipment Bar Chart */}
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold">Số Lượng NG Theo Thiết Bị</h3>
              <p className="text-sm text-muted-foreground">So sánh các thiết bị</p>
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

          {/* NG Reason by Equipment Stacked Chart */}
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold">Nguyên Nhân NG Theo Máy</h3>
              <p className="text-sm text-muted-foreground">Phân bổ theo từng loại lỗi</p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ngStatistics.equipmentReasonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="equipment" fontSize={12} />
                <YAxis fontSize={12} />
                <RechartTooltip />
                <Legend fontSize={12} />
                <Bar dataKey="Sai kích thước" stackId="a" fill="#ef4444" />
                <Bar dataKey="Bề mặt xấu" stackId="a" fill="#f97316" />
                <Bar dataKey="Vỡ" stackId="a" fill="#eab308" />
                <Bar dataKey="Biến dạng" stackId="a" fill="#6366f1" />
                <Bar dataKey="Nút" stackId="a" fill="#3b82f6" />
                <Bar dataKey="Khác" stackId="a" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Pareto Chart */}
        <Card className="p-4">
          <div className="mb-4">
            <h3 className="font-semibold">Biểu Đồ Pareto - Nguyên Nhân NG</h3>
            <p className="text-sm text-muted-foreground">Nguyên nhân chính gây lỗi (80/20 rule)</p>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={ngStatistics.paretoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="reason" fontSize={12} />
              <YAxis yAxisId="left" fontSize={12} label={{ value: "Số lượng NG", angle: -90, position: "insideLeft" }} />
              <YAxis yAxisId="right" orientation="right" fontSize={12} label={{ value: "% Tích lũy", angle: 90, position: "insideRight" }} />
              <RechartTooltip formatter={(value, name) => name === "percentage" ? `${value}%` : `${value} sản phẩm`} />
              <Bar yAxisId="left" dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="percentage" stroke="#1f2937" strokeWidth={2} dot={{ fill: "#1f2937", r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        {/* Detail Statistics Table */}
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Chi Tiết Thống Kê Theo Nguyên Nhân & Thiết Bị</h3>
              <p className="text-sm text-muted-foreground">Danh sách chi tiết lỗi sản phẩm</p>
            </div>
            <span className="text-sm font-medium text-primary">Tổng: {ngStatistics.detailTable.length} dòng</span>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="text-center font-semibold">HẠNG</TableHead>
                  <TableHead className="font-semibold">NGUYÊN NHÂN</TableHead>
                  <TableHead className="font-semibold">THIẾT BỊ</TableHead>
                  <TableHead className="text-right font-semibold">SỐ LƯỢNG NG</TableHead>
                  <TableHead className="text-right font-semibold">TỈ LỆ (%)</TableHead>
                  <TableHead className="text-right font-semibold">% TÍCH LŨY</TableHead>
                  <TableHead className="text-center font-semibold">MỨC ĐỘ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ngStatistics.detailTable.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-slate-50">
                    <TableCell className="text-center font-bold text-primary">#{idx + 1}</TableCell>
                    <TableCell>{item.reason}</TableCell>
                    <TableCell>
                      <span className="px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-medium">
                        {item.equipment}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center justify-end gap-3">
                              <div className="w-32 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-red-600 rounded-full transition-all duration-500"
                                  style={{ width: `${item.percentage}%` }}
                                />
                              </div>
                              <span className="font-semibold text-red-600 w-12 text-right">{item.percentage.toFixed(1)}%</span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{item.quantity} lỗi - {item.percentage.toFixed(1)}%</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-blue-600">{item.cumulative.toFixed(1)}%</TableCell>
                    <TableCell className="text-center">
                      <span className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        item.cumulative <= 80 ? "bg-red-50 text-red-700" :
                        item.cumulative <= 95 ? "bg-amber-50 text-amber-700" :
                        "bg-green-50 text-green-700"
                      )}>
                        {item.cumulative <= 80 ? "Cao" : item.cumulative <= 95 ? "Trung bình" : "Thấp"}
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
