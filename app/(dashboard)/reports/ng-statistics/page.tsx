"use client"

import { useState } from "react"
import { AppLayout } from "@/components/oee/app-layout"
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
import { cn } from "@/lib/utils"
import { ngStatistics, products } from "@/lib/mock-data"
import { Search, RefreshCw, TrendingUp, AlertTriangle, ChevronUp, ChevronDown } from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"

export default function NGStatisticsPage() {
  const [filters, setFilters] = useState({
    fromDate: "2025-02-01",
    toDate: "2025-02-26",
    productId: "all",
  })
  const [viewMode, setViewMode] = useState<"day" | "week">("day")

  return (
    <AppLayout>
      <div className="space-y-6">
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
                <Tooltip />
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
              <ResponsiveContainer width={200} height={200}>
                <PieChart>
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
              </ResponsiveContainer>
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
      </div>
    </AppLayout>
  )
}
