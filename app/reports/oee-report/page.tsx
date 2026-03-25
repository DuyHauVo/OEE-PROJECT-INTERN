"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/oee/app-layout"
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
  ComposedChart,
} from "recharts"

interface OEEData {
  date: string
  device: string
  shift?: string
  availability: number
  performance: number
  quality: number
  oee: number
  totalHours: number
  downtime: number
  assessment: "Trung bình" | "Cần cải thiện" | "Xuất sắc"
}

export default function OEEReportPage() {
  const [fromDate, setFromDate] = useState("03/17/2026")
  const [toDate, setToDate] = useState("03/17/2026")
  const [selectedDevice, setSelectedDevice] = useState("all")

  // Mock OEE data
  const mockOEEData: OEEData[] = [
    { date: "03/17/2026", device: "VF4-Phay 01", availability: 88.5, performance: 87.2, quality: 97.8, oee: 75.5, totalHours: 480, downtime: 24.8, assessment: "Trung bình" },
    { date: "03/17/2026", device: "VF4-Phay 02", availability: 89.1, performance: 85.4, quality: 97.2, oee: 74.0, totalHours: 480, downtime: 17.2, assessment: "Cần cải thiện" },
    { date: "03/17/2026", device: "VF4-Phay 03", availability: 90.2, performance: 86, quality: 97.5, oee: 75.6, totalHours: 480, downtime: 13.8, assessment: "Trung bình" },
    { date: "03/17/2026", device: "Tiên CNC 01", availability: 85.3, performance: 84.1, quality: 96.5, oee: 69.2, totalHours: 480, downtime: 22.8, assessment: "Cần cải thiện" },
    { date: "03/17/2026", device: "Tiên CNC 02", availability: 79.4, performance: 79.8, quality: 96.8, oee: 61.3, totalHours: 480, downtime: 10.8, assessment: "Cần cải thiện" },
    { date: "03/17/2026", device: "Mài 01", availability: 92.1, performance: 88.3, quality: 97.9, oee: 79.6, totalHours: 480, downtime: 6.7, assessment: "Trung bình" },
  ]

  // Trend data
  const trendData = [
    { date: "1/2", oee: 70, availability: 82, performance: 85, quality: 95 },
    { date: "2/2", oee: 72, availability: 84, performance: 86, quality: 96 },
    { date: "3/2", oee: 71, availability: 83, performance: 85, quality: 95 },
    { date: "5/2", oee: 73, availability: 85, performance: 87, quality: 96 },
    { date: "7/2", oee: 72, availability: 84, performance: 86, quality: 95 },
    { date: "9/2", oee: 71, availability: 83, performance: 85, quality: 94 },
    { date: "11/2", oee: 74, availability: 86, performance: 88, quality: 97 },
    { date: "13/2", oee: 73, availability: 85, performance: 87, quality: 96 },
    { date: "15/2", oee: 72, availability: 84, performance: 86, quality: 95 },
    { date: "17/2", oee: 75, availability: 87, performance: 89, quality: 97 },
    { date: "19/2", oee: 73, availability: 85, performance: 87, quality: 96 },
    { date: "21/2", oee: 74, availability: 86, performance: 88, quality: 97 },
    { date: "23/2", oee: 72, availability: 84, performance: 86, quality: 95 },
    { date: "25/2", oee: 71, availability: 83, performance: 85, quality: 94 },
    { date: "26/2", oee: 70, availability: 82, performance: 84, quality: 93 },
  ]

  // Calculate metrics
  const filteredData = useMemo(() => {
    return selectedDevice === "all" ? mockOEEData : mockOEEData.filter(d => d.device === selectedDevice)
  }, [selectedDevice])

  const metrics = useMemo(() => {
    const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0
    return {
      oeeAverage: avg(filteredData.map(d => d.oee)).toFixed(1),
      availability: avg(filteredData.map(d => d.availability)).toFixed(1),
      performance: avg(filteredData.map(d => d.performance)).toFixed(1),
      quality: avg(filteredData.map(d => d.quality)).toFixed(1),
      topDevice: filteredData.reduce((max, d) => d.oee > max.oee ? d : max, filteredData[0] || {}),
    }
  }, [filteredData])

  const devices = ["VF4-Phay 01", "VF4-Phay 02", "VF4-Phay 03", "Tiên CNC 01", "Tiên CNC 02", "Mài 01"]

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-8 h-8 text-orange-500" />
              Báo Cáo Chỉ Số OEE
            </h1>
            <p className="text-sm text-slate-500 mt-1">Phân tích Availability (A), Performance (P), Quality (Q) và OEE tổng hợp theo thiết bị</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" />
              Excel
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" />
              PDF
            </Button>
            <Button size="sm" className="bg-orange-500 hover:bg-orange-600 gap-2">
              <Printer className="w-4 h-4" />
              In báo cáo
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4 border-slate-200">
          <div className="flex items-end gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs font-semibold text-slate-600 mb-2 block">THIẾT BỊ</Label>
              <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả thiết bị</SelectItem>
                  {devices.map(device => (
                    <SelectItem key={device} value={device}>{device}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-600 mb-2 block">TỪ NGÀY</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 text-sm w-[140px]" />
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-600 mb-2 block">ĐẾN NGÀY</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 text-sm w-[140px]" />
            </div>
            <Button className="bg-orange-500 hover:bg-orange-600 h-9 px-6">Lọc</Button>
            <Button variant="outline" size="sm" className="h-9 px-4" onClick={() => { setFromDate("03/17/2026"); setToDate("03/17/2026"); setSelectedDevice("all") }}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 border-t-4 border-t-orange-500">
            <div className="text-xs font-semibold text-slate-600 mb-1">OEE TRUNG BÌNH</div>
            <div className="text-3xl font-bold text-orange-500">{metrics.oeeAverage}%</div>
            <div className="text-xs text-slate-500 mt-2">{fromDate}</div>
            <div className="text-xs text-red-500 mt-1">▼ -1.8% so với kỳ trước</div>
            <div className="text-xs text-red-600 mt-1 font-medium">Cần cải thiện</div>
          </Card>

          <Card className="p-4 border-t-4 border-t-blue-500">
            <div className="text-xs font-semibold text-slate-600 mb-1">MỤC ĐỘ SẴN SÀNG (A)</div>
            <div className="text-3xl font-bold text-blue-500">{metrics.availability}%</div>
            <div className="text-xs text-slate-500 mt-2">Availability Rate</div>
            <div className="text-xs text-green-600 mt-1">▲ +0.6% so với kỳ trước</div>
            <div className="text-xs text-green-600 mt-1 font-medium">Tốt</div>
          </Card>

          <Card className="p-4 border-t-4 border-t-green-500">
            <div className="text-xs font-semibold text-slate-600 mb-1">HIỆU SUẤT (P)</div>
            <div className="text-3xl font-bold text-green-500">{metrics.performance}%</div>
            <div className="text-xs text-slate-500 mt-2">Performance Rate</div>
            <div className="text-xs text-yellow-600 mt-1">— On đính</div>
            <div className="text-xs text-yellow-600 mt-1 font-medium">Bình thường</div>
          </Card>

          <Card className="p-4 border-t-4 border-t-purple-500">
            <div className="text-xs font-semibold text-slate-600 mb-1">CHẤT LƯỢNG (Q)</div>
            <div className="text-3xl font-bold text-purple-500">{metrics.quality}%</div>
            <div className="text-xs text-slate-500 mt-2">Quality Rate</div>
            <div className="text-xs text-green-600 mt-1">▲ +0.3% so với kỳ trước</div>
            <div className="text-xs text-green-600 mt-1 font-medium">Xuất sắc</div>
          </Card>

          <Card className="p-4 border-t-4 border-t-red-500">
            <div className="text-xs font-semibold text-slate-600 mb-1">MÁY OEE THẤP NHẤT</div>
            <div className="text-lg font-bold text-red-500">{metrics.topDevice?.device || 'N/A'}</div>
            <div className="text-xs text-slate-500 mt-2">OEE: {metrics.topDevice?.oee?.toFixed(1) || '0'}%</div>
            <div className="text-xs text-slate-600 mt-1">A: {metrics.topDevice?.availability?.toFixed(1) || '0'}% • P: {metrics.topDevice?.performance?.toFixed(1) || '0'}%</div>
            <div className="text-xs text-red-600 mt-1 font-medium">Ưu tiên xử lý</div>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 gap-6">
          {/* Device OEE Chart - Changed to vertical bars */}
          <Card className="p-4">
            <h3 className="font-semibold text-slate-900 mb-4">Chỉ Số OEE Theo Thiết Bị</h3>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={mockOEEData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="device" angle={-45} textAnchor="end" height={80} fontSize={12} />
                <YAxis domain={[0, 100]} />
                <RechartTooltip formatter={(value) => `${value}%`} />
                <Legend />
                <Bar dataKey="oee" fill="#f97316" name="OEE" />
                <Bar dataKey="availability" fill="#3b82f6" name="A" />
                <Bar dataKey="performance" fill="#10b981" name="P" />
                <Bar dataKey="quality" fill="#a855f7" name="Q" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Trend Chart */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Xu Hướng OEE Theo Ngày – 17/3/2026</h3>
            <Button variant="outline" size="sm">
              Ngày
              <RefreshCw className="w-3 h-3 ml-2" />
            </Button>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" />
              <YAxis domain={[60, 100]} />
              <RechartTooltip formatter={(value) => `${value}%`} />
              <Legend />
              <Line type="monotone" dataKey="oee" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} name="OEE" />
              <Line type="monotone" dataKey="availability" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" name="A" />
              <Line type="monotone" dataKey="performance" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" name="P" />
              <Line type="monotone" dataKey="quality" stroke="#a855f7" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" name="Q" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Detail Table */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Chi Tiết OEE Tùng Thiết Bị</h3>
            <span className="text-sm text-slate-500">Cập nhật 26/02/2025</span>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="text-slate-600 font-semibold">THIẾT BỊ</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">TỔNG GIỜ KH</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">A (%)</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">P (%)</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">Q (%)</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">OEE (%)</TableHead>
                  <TableHead className="text-right text-slate-600 font-semibold">TG TỔN THẤT (H)</TableHead>
                  <TableHead className="text-slate-600 font-semibold">ĐÁNH GIÁ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockOEEData.map((row, idx) => (
                  <TableRow key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">{row.device}</TableCell>
                    <TableCell className="text-right text-slate-600">{row.totalHours}h</TableCell>
                    <TableCell className="text-right">
                      <div className="w-24 ml-auto">
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500" style={{ width: `${row.availability}%` }} />
                        </div>
                        <div className="text-sm font-semibold text-blue-600 mt-1">{row.availability.toFixed(1)}%</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="w-24 ml-auto">
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-green-500" style={{ width: `${row.performance}%` }} />
                        </div>
                        <div className="text-sm font-semibold text-green-600 mt-1">{row.performance.toFixed(1)}%</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="w-24 ml-auto">
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500" style={{ width: `${row.quality}%` }} />
                        </div>
                        <div className="text-sm font-semibold text-purple-600 mt-1">{row.quality.toFixed(1)}%</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-orange-600">{row.oee.toFixed(1)}%</TableCell>
                    <TableCell className="text-right text-slate-600">{row.downtime.toFixed(1)}h</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        row.assessment === "Trung bình" && "bg-amber-50 text-amber-700 border-amber-200",
                        row.assessment === "Cần cải thiện" && "bg-red-50 text-red-700 border-red-200",
                        row.assessment === "Xuất sắc" && "bg-green-50 text-green-700 border-green-200"
                      )}>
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
    </AppLayout>
  )
}
