"use client"

import { useState } from "react"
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
import { Download, Printer, ChevronLeft, ChevronRight } from "lucide-react"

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

const mockReportData: ReportData[] = [
  {
    date: "25-JEP-2024",
    jobId: "202609250001",
    machineCode: "52964525",
    productCode: "1205664",
    process: "May cắt C1",
    quantity: 1000,
    priority: "Cấp",
    machine: "Máy cắt 01",
    targetQty: 900,
    oeePercent: 92,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 8,
    defectRate: "92%",
    ngPercent: "95%",
    ngReason: "Cắt",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250002",
    machineCode: "4679645",
    productCode: "4657645",
    process: "May dập",
    quantity: 280,
    priority: "bình",
    machine: "Máy dập",
    targetQty: 260,
    oeePercent: 75,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 18,
    defectRate: "64%",
    ngPercent: "45%",
    ngReason: "Dập",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250003",
    machineCode: "4564356",
    productCode: "1205664",
    process: "May ưu",
    quantity: 1500,
    priority: "ưu",
    machine: "Máy ưu",
    targetQty: 1850,
    oeePercent: 88,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 4,
    defectRate: "85%",
    ngPercent: "93%",
    ngReason: "Rơi",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250004",
    machineCode: "4956966",
    productCode: "4956966",
    process: "May cắt C2",
    quantity: 870,
    priority: "Cấp",
    machine: "Máy cắt 02",
    targetQty: 900,
    oeePercent: 68,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 22,
    defectRate: "60%",
    ngPercent: "55%",
    ngReason: "Cắt",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250005",
    machineCode: "5797798",
    productCode: "1205664",
    process: "May cắt C3",
    quantity: 2650,
    priority: "Cấp",
    machine: "Máy cắt 03",
    targetQty: 2820,
    oeePercent: 90,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 6,
    defectRate: "90%",
    ngPercent: "93%",
    ngReason: "Cắt",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250006",
    machineCode: "8675746",
    productCode: "1205664",
    process: "May cắt C1",
    quantity: 2063,
    priority: "Cấp",
    machine: "Máy cắt 01",
    targetQty: 1700,
    oeePercent: 72,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 15,
    defectRate: "72%",
    ngPercent: "72%",
    ngReason: "Cắt",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250007",
    machineCode: "7986546",
    productCode: "1205664",
    process: "May cắt C2",
    quantity: 2063,
    priority: "Cấp",
    machine: "Máy cắt 02",
    targetQty: 1980,
    oeePercent: 88,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 3,
    defectRate: "95%",
    ngPercent: "97%",
    ngReason: "Cắt",
  },
  {
    date: "25-JEP-2024",
    jobId: "202609250008",
    machineCode: "4534536",
    productCode: "1205664",
    process: "May dập",
    quantity: 2063,
    priority: "bình",
    machine: "Máy dập",
    targetQty: 1400,
    oeePercent: 28,
    processStartTime: "1:05:20",
    processEndTime: "2:10:40",
    runTime: "1:05:20",
    defectQty: 30,
    defectRate: "62%",
    ngPercent: "58%",
    ngReason: "Dập",
  },
]

export default function DailyProductionReportPage() {
  const [filters, setFilters] = useState({
    keyword: "",
    jobId: "2024092501",
    productCode: "",
    status: "",
    machineCode: "",
    dateFrom: "09/25/2024",
    dateTo: "09/25/2024",
  })

  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10
  const totalPages = Math.ceil(mockReportData.length / pageSize)
  const startIdx = (currentPage - 1) * pageSize
  const visibleData = mockReportData.slice(startIdx, startIdx + pageSize)

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => {
    setFilters({
      keyword: "",
      jobId: "2024092501",
      productCode: "",
      status: "",
      machineCode: "",
      dateFrom: "09/25/2024",
      dateTo: "09/25/2024",
    })
  }

  // Calculate summary metrics
  const totalOrders = mockReportData.length
  const totalQuantity = mockReportData.reduce((sum, item) => sum + item.quantity, 0)
  const totalDefects = mockReportData.reduce((sum, item) => sum + item.defectQty, 0)
  const avgOEE = Math.round(
    mockReportData.reduce((sum, item) => sum + item.oeePercent, 0) / mockReportData.length
  )
  const avgEfficiency = Math.round(
    mockReportData.reduce((sum, item) => sum + parseInt(item.defectRate), 0) / mockReportData.length
  )
  const errorRate = Math.round(
    (totalDefects / totalQuantity) * 100
  )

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

  return (
    <AppLayout title="Báo cáo sản xuất">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Báo cáo sản xuất hàng ngày</h1>
            <p className="text-sm text-muted-foreground">SỨ GHI - 2024-09-25</p>
          </div>
          <div className="flex gap-2">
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
                  <SelectItem value="2024092501">2024092501</SelectItem>
                  <SelectItem value="2024092502">2024092502</SelectItem>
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
                  <SelectItem value="sp1">Sản phẩm 1</SelectItem>
                  <SelectItem value="sp2">Sản phẩm 2</SelectItem>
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
                  <SelectItem value="m1">Máy 1</SelectItem>
                  <SelectItem value="m2">Máy 2</SelectItem>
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
                  <TableHead className="text-xs font-semibold uppercase">Mã JobID</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Mã sản phẩm</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">SL mục tiêu</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Công đoạn</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">SL thực tế</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Số lượng NG</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG bắt đầu</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG kết thúc</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">TG chạy</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Tỷ lệ hấy chạy</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Hiệu suất</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Tỷ lệ NG</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Độ ưu tiên</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleData.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="text-sm">{startIdx + idx + 1}</TableCell>
                    <TableCell className="text-sm">{item.date}</TableCell>
                    <TableCell className="text-sm font-medium text-blue-600">{item.jobId}</TableCell>
                    <TableCell className="text-sm">{item.productCode}</TableCell>
                    <TableCell className="text-sm font-medium">{item.targetQty}</TableCell>
                    <TableCell className="text-sm">{item.process}</TableCell>
                    <TableCell className="text-sm font-medium">{item.quantity}</TableCell>
                    <TableCell className="text-sm">{item.defectQty}</TableCell>
                    <TableCell className="text-sm">{item.processStartTime}</TableCell>
                    <TableCell className="text-sm">{item.processEndTime}</TableCell>
                    <TableCell className="text-sm">{item.runTime}</TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="secondary" className={cn("text-xs", getPercentageColor(parseInt(item.defectRate)))}>
                        {item.defectRate}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="secondary" className={cn("text-xs", getPercentageColor(item.oeePercent))}>
                        {item.oeePercent}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="secondary" className={cn("text-xs", getPercentageColor(parseInt(item.ngPercent)))}>
                        {item.ngPercent}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge className={cn("text-xs border", getPriorityColor(item.priority))}>
                        {item.priority}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-3 border-t">
            <div className="text-sm text-muted-foreground">
              Hiển thị 1-{Math.min(pageSize, mockReportData.length)}/{mockReportData.length} bản ghi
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
