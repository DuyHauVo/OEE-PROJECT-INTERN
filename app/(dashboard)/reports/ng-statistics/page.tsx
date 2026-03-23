"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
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
import { useNgStatistics } from "@/features/production/hooks/useNgStatistics"
import { useProducts } from "@/features/master-data/hooks/useMasterData"
import { Search, RefreshCw, TrendingUp, AlertTriangle, ChevronUp, ChevronDown, Loader2 } from "lucide-react"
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
import { format, subDays } from "date-fns"

export default function NGStatisticsPage() {
  const [filters, setFilters] = useState({
    fromDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    toDate: format(new Date(), 'yyyy-MM-dd'),
    productId: "all",
  })
  const [viewMode, setViewMode] = useState<"day" | "week">("day")

  // API Hooks
  const { data: productsData = [] } = useProducts()
  const { data: ngStats, isLoading, refetch } = useNgStatistics(filters)

  const handleRefresh = () => {
    refetch()
  }

  const stats = ngStats || {
    totalNG: 0,
    ngRate: 0,
    totalProduction: 0,
    topMachine: { name: 'N/A', count: 0, rate: 0 },
    topReason: { name: 'N/A', count: 0, percentage: 0 },
    dailyData: [],
    reasonBreakdown: [],
    ngTrend: 0,
    rateTrend: 0
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="fixed inset-0 bg-white/50 z-50 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Từ ngày</span>
            <Input
              type="date"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
              className="w-40 border-slate-200 text-xs font-bold"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đến ngày</span>
            <Input
              type="date"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
              className="w-40 border-slate-200 text-xs font-bold"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sản phẩm</span>
            <Select value={filters.productId} onValueChange={(v) => setFilters({ ...filters, productId: v })}>
              <SelectTrigger className="w-48 border-slate-200 text-xs font-bold">
                <SelectValue placeholder="Tất cả sản phẩm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả sản phẩm</SelectItem>
                {productsData.map((p: any) => (
                  <SelectItem key={p._id} value={p.productId}>{p.productName || p.productId}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="bg-primary hover:bg-primary/90" onClick={handleRefresh}>
            <Search className="h-4 w-4 mr-2" />
            Lọc
          </Button>
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total NG */}
          <Card className="p-5 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group bg-white">
            <div className="absolute top-0 right-0 w-24 h-24 bg-red-50 rounded-full blur-3xl -mr-8 -mt-8" />
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">TỔNG SỐ LƯỢNG NG</div>
            <div className="flex items-end justify-between relative z-10">
              <div>
                <div className="text-4xl font-black text-red-500 tabular-nums tracking-tighter">{stats.totalNG}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mt-1">Sản phẩm không đạt</div>
              </div>
              <TrendingUp className="h-10 w-10 text-red-100 group-hover:text-red-200 transition-colors" />
            </div>
          </Card>

          {/* NG Rate */}
          <Card className="p-5 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group bg-white">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-full blur-3xl -mr-8 -mt-8" />
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">TỈ LỆ NG TRUNG BÌNH</div>
            <div className="flex items-end justify-between relative z-10">
              <div>
                <div className="text-4xl font-black text-amber-500 tabular-nums tracking-tighter">{stats.ngRate.toFixed(2)}%</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mt-1">Trên tổng {stats.totalProduction.toLocaleString()} SP</div>
              </div>
              <TrendingUp className="h-10 w-10 text-amber-100 group-hover:text-amber-200 transition-colors" />
            </div>
          </Card>

          {/* Top Machine */}
          <Card className="p-5 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group bg-white">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-full blur-3xl -mr-8 -mt-8" />
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">MÁY CÓ NG CAO NHẤT</div>
            <div className="flex items-end justify-between relative z-10">
              <div>
                <div className="text-2xl font-black text-blue-600 truncate max-w-[180px]">{stats.topMachine.name}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                  {stats.topMachine.count} SP - Tỉ lệ {stats.topMachine.rate}%
                </div>
              </div>
            </div>
          </Card>

          {/* Top Reason */}
          <Card className="p-5 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group bg-white">
            <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full blur-3xl -mr-8 -mt-8" />
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">NGUYÊN NHÂN PHỔ BIẾN</div>
            <div className="flex items-end justify-between relative z-10">
              <div>
                <div className="text-2xl font-black text-slate-700 truncate max-w-[180px]">{stats.topReason.name}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                  {stats.topReason.count} SP - {stats.topReason.percentage}% tổng NG
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Line Chart */}
          <Card className="p-6 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">Xu Hướng Số Lượng NG</h3>
                <p className="text-[10px] font-medium text-slate-400 uppercase mt-1">Tổng cộng: {stats.totalNG} sản phẩm lỗi</p>
              </div>
            </div>
            <div className="h-[300px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    fontSize={10} 
                    fontWeight="bold" 
                    axisLine={false} 
                    tickLine={false}
                    tickFormatter={(val) => format(new Date(val), 'dd/MM')}
                  />
                  <YAxis fontSize={10} fontWeight="bold" axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}
                    labelStyle={{ fontWeight: 'bold', fontSize: '12px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#ef4444"
                    strokeWidth={4}
                    dot={{ fill: "#ef4444", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Pie Chart */}
          <Card className="p-6 border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">Phân Bổ Nguyên Nhân NG</h3>
                <p className="text-[10px] font-medium text-slate-400 uppercase mt-1">Tỉ lệ % theo từng loại lỗi</p>
              </div>
              <span className="text-[10px] font-black text-primary bg-primary/10 px-2 py-1 rounded">{stats.reasonBreakdown.length} LOẠI LỖI</span>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="relative h-[220px] w-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.reasonBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={90}
                      dataKey="count"
                      paddingAngle={5}
                    >
                      {stats.reasonBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-black text-slate-700">{stats.totalNG}</span>
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">TỔNG NG</span>
                </div>
              </div>
              <div className="flex-1 w-full space-y-3">
                {stats.reasonBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-bold text-slate-600 group-hover:text-slate-900 transition-colors">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-black text-slate-700 tabular-nums">{item.count}</span>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums w-12 text-right">{item.percentage}%</span>
                    </div>
                  </div>
                ))}
                {stats.reasonBreakdown.length === 0 && (
                  <div className="text-center py-10 text-xs font-medium text-slate-400">
                    Chưa có dữ liệu phân bổ
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
