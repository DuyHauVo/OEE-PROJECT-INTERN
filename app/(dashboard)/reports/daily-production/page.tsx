"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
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
import { Download, Printer, ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { useProductionTasks } from "@/features/production/hooks/useProductionTasks"
import { format } from "date-fns"
import { ProductionTask } from "@/lib/types"

interface ReportData {
  date: string
  jobId: string
  machineCode: string
  productCode: string
  process: string
  quantity: number
  priority: "Cấp" | "bình" | "ưu"
  machine: string
  targetQty: number
  oeePercent: number
  processStartTime: string
  processEndTime: string
  runTime: string
  defectQty: number
  defectRate: string
  ngPercent: string
  ngReason: string
}


export default function DailyProductionReportPage() {
  const today = format(new Date(), "yyyy-MM-dd")
  const [filters, setFilters] = useState({
    keyword: "",
    jobId: "",
    productCode: "",
    status: "",
    machineCode: "",
    dateFrom: today,
    dateTo: today,
  })

  const { data: tasks = [], isLoading } = useProductionTasks({
    startDate: filters.dateFrom,
    endDate: filters.dateTo,
    key: filters.machineCode,
  })

  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const handleReset = () => {
    setFilters({
      keyword: "",
      jobId: "",
      productCode: "",
      status: "",
      machineCode: "",
      dateFrom: today,
      dateTo: today,
    })
  }

  // Filter tasks locally based on keyword and other filters that might be client-side only for now
  const filteredTasks = tasks.filter(task => {
    if (filters.keyword && !task.jobId?.toLowerCase().includes(filters.keyword.toLowerCase()) && !task.productName?.toLowerCase().includes(filters.keyword.toLowerCase())) return false
    if (filters.jobId && filters.jobId !== "all_jobs" && task.jobId !== filters.jobId) return false
    if (filters.productCode && filters.productCode !== "all_products" && task.productCode !== filters.productCode) return false
    if (filters.status && task.status !== filters.status) return false
    return true
  })

  const totalPages = Math.ceil(filteredTasks.length / pageSize)
  const startIdx = (currentPage - 1) * pageSize
  const visibleData = filteredTasks.slice(startIdx, startIdx + pageSize)

  // Calculate summary metrics
  const totalOrders = filteredTasks.length
  const totalQuantity = filteredTasks.reduce((sum, item) => sum + (item.actualQuantity || 0), 0)
  const totalDefects = filteredTasks.reduce((sum, item) => sum + (item.ngQuantity || 0), 0)
  
  // Get unique values for filters
  const uniqueJobIds = Array.from(new Set(tasks.map(t => t.jobId).filter(Boolean)))
  const uniqueProductCodes = Array.from(new Set(tasks.map(t => t.productCode).filter(Boolean)))
  const uniqueMachineCodes = Array.from(new Set(tasks.map(t => t.key).filter(Boolean)))

  // OEE Logic (Simplified for report based on available data)
  const calculateOEE = (task: ProductionTask) => {
    if (!task.actualQuantity || task.actualQuantity === 0) return 0
    // Simplified: Quality = (Actual - NG) / Actual
    const quality = ((task.actualQuantity - (task.ngQuantity || 0)) / task.actualQuantity) * 100
    // Placeholder for availability and performance if not fully tracked yet
    const availability = task.status === 'completed' ? 100 : 85 
    const performance = (task.actualQuantity / (task.targetQuantity || 1)) * 100
    return Math.round((availability * performance * quality) / 10000)
  }

  const avgOEE = filteredTasks.length > 0 
    ? Math.round(filteredTasks.reduce((sum, item) => sum + calculateOEE(item), 0) / filteredTasks.length)
    : 0

  const avgEfficiency = filteredTasks.length > 0
    ? Math.round(filteredTasks.reduce((sum, item) => sum + ((item.actualQuantity || 0) / (item.targetQuantity || 1)) * 100, 0) / filteredTasks.length)
    : 0

  const errorRate = totalQuantity > 0 ? Math.round((totalDefects / totalQuantity) * 100) : 0

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Cấp":
        return "bg-red-100 text-red-700 border-red-300"
      case "bình":
        return "bg-blue-100 text-blue-700 border-blue-300"
      case "ưu":
        return "bg-purple-100 text-purple-700 border-purple-300"
      default:
        return ""
    }
  }

  const getPercentageColor = (value: number) => {
    if (value >= 80) return "bg-green-100 text-green-700"
    if (value >= 60) return "bg-yellow-100 text-yellow-700"
    return "bg-red-100 text-red-700"
  }

  const formatDuration = (ms: number) => {
    if (ms < 0) return "-"
    const totalSeconds = Math.floor(ms / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Báo cáo sản xuất hàng ngày</h1>
            <p className="text-sm text-muted-foreground uppercase">{filters.dateFrom === filters.dateTo ? format(new Date(filters.dateFrom), "dd-MMM-yyyy") : `${filters.dateFrom} - ${filters.dateTo}`}</p>
          </div>
          <div className="flex gap-2">
            {isLoading && <Loader2 className="h-5 w-5 animate-spin text-blue-600 self-center mr-2" />}
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Xuất Excel
            </Button>
            <Button variant="outline" className="gap-2">
              <Printer className="h-4 w-4" />
              In báo cáo
            </Button>
          </div>
        </div>

        {/* Filter Section */}
        <Card className="p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide mb-4 text-muted-foreground">
            Thống kê chi tiết
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Row 1 */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Tìm kiếm từ khóa
              </Label>
              <Input
                placeholder="Nhập từ khóa..."
                value={filters.keyword}
                onChange={(e) => handleFilterChange("keyword", e.target.value)}
                className="text-sm"
              />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Mã JobID
              </Label>
              <Select value={filters.jobId} onValueChange={(v) => handleFilterChange("jobId", v)}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_jobs">-- Tất cả LSX --</SelectItem>
                  {uniqueJobIds.map(id => (
                    <SelectItem key={id} value={id || ""}>{id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Mã sản phẩm
              </Label>
              <Select value={filters.productCode} onValueChange={(v) => handleFilterChange("productCode", v)}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="-- Mã sản phẩm --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_products">-- Tất cả sản phẩm --</SelectItem>
                  {uniqueProductCodes.map(code => (
                    <SelectItem key={code} value={code || ""}>{code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Trạng thái LSX
              </Label>
              <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="-- Trạng thái --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="running">Đang chạy</SelectItem>
                  <SelectItem value="stopped">Dừng</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Row 2 */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Mã thiết bị
              </Label>
              <Select value={filters.machineCode} onValueChange={(v) => handleFilterChange("machineCode", v)}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="-- Mã thiết bị --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_machines">-- Tất cả thiết bị --</SelectItem>
                  {uniqueMachineCodes.map(code => (
                    <SelectItem key={code} value={code || ""}>{code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                Thời gian
              </Label>
              <Input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                className="text-sm"
              />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">
                &nbsp;
              </Label>
              <Input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="flex gap-2 items-end">
              <Button onClick={() => {}} className="flex-1">
                Lọc lại
              </Button>
              <Button variant="outline" onClick={handleReset} className="flex-1">
                Truy vấn
              </Button>
            </div>
          </div>
        </Card>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{totalOrders}</div>
            <div className="text-xs text-muted-foreground mt-1">Tổng đơn SX</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{totalQuantity.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground mt-1">SL lượng SX</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-red-600">{totalDefects}</div>
            <div className="text-xs text-muted-foreground mt-1">SL lượng NG</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-amber-600">{avgOEE}%</div>
            <div className="text-xs text-muted-foreground mt-1">OEE Trung bình</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{avgEfficiency}%</div>
            <div className="text-xs text-muted-foreground mt-1">Hiệu suất TL</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-3xl font-bold text-red-600">{errorRate}%</div>
            <div className="text-xs text-muted-foreground mt-1">TL lỗi NG</div>
          </Card>
        </div>

        {/* Data Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-xs font-semibold uppercase">STT</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Ngày SX</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Thiết bị</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Mã JobID</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Mã sản phẩm</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">SL mục tiêu</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Công đoạn</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">SL thực tế</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Số lượng NG</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG bắt đầu</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG kết thúc</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG chạy</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Hiệu suất</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">OEE</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Tỷ lệ NG</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Độ ưu tiên</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-10 text-muted-foreground">
                      {isLoading ? "Đang tải dữ liệu..." : "Không tìm thấy dữ liệu sản xuất cho khoảng thời gian này."}
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleData.map((item, idx) => {
                    const oee = calculateOEE(item)
                    const efficiency = Math.round(((item.actualQuantity || 0) / (item.targetQuantity || 1)) * 100)
                    const ngRate = item.actualQuantity ? Math.round(((item.ngQuantity || 0) / item.actualQuantity) * 100) : 0
                    
                    const effectiveStartTime = item.actualStartTime || (item.status !== 'pending' ? item.createdAt : null)
                    const effectiveEndTime = item.actualEndTime || (item.status === 'completed' ? item.updatedAt : null)
                    const durationMs = effectiveStartTime ? (
                      (effectiveEndTime ? new Date(effectiveEndTime).getTime() : Date.now()) 
                      - new Date(effectiveStartTime).getTime()
                    ) : 0

                    return (
                      <TableRow key={item._id || item.id || idx} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="text-sm">{startIdx + idx + 1}</TableCell>
                        <TableCell className="text-sm">{item.date ? format(new Date(item.date), "dd-MM-yyyy") : "-"}</TableCell>
                        <TableCell className="text-sm font-medium">{item.deviceName || item.key}</TableCell>
                        <TableCell className="text-sm font-medium text-blue-600">{item.jobId}</TableCell>
                        <TableCell className="text-sm">{item.productId}</TableCell>
                        <TableCell className="text-sm font-medium">{item.targetQuantity}</TableCell>
                        <TableCell className="text-sm">{item.process}</TableCell>
                        <TableCell className="text-sm font-medium">{item.actualQuantity}</TableCell>
                        <TableCell className="text-sm">{item.ngQuantity || 0}</TableCell>
                        <TableCell className="text-sm min-w-[100px]">{effectiveStartTime ? format(new Date(effectiveStartTime), "HH:mm:ss") : "-"}</TableCell>
                        <TableCell className="text-sm min-w-[100px]">{effectiveEndTime ? format(new Date(effectiveEndTime), "HH:mm:ss") : "-"}</TableCell>
                        <TableCell className="text-sm min-w-[100px]">
                          {formatDuration(durationMs)}
                        </TableCell>
                        <TableCell className="text-sm">
                          <Badge variant="secondary" className={cn("text-xs", getPercentageColor(efficiency))}>
                            {efficiency}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          <Badge variant="secondary" className={cn("text-xs", getPercentageColor(oee))}>
                            {oee}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          <Badge variant="secondary" className={cn("text-xs", getPercentageColor(100 - ngRate))}>
                            {ngRate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-center">
                          <Badge className={cn("text-xs border uppercase", getPriorityColor(item.priority || "medium"))}>
                            {item.priority || "Bình"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-3 border-t">
            <div className="text-sm text-muted-foreground">
              Hiển thị {startIdx + 1}-{Math.min(startIdx + pageSize, filteredTasks.length)}/{filteredTasks.length} bản ghi
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className="w-8 h-8 p-0"
                >
                  {page}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}
