"use client"

import { useState } from "react"
import { useProductionReportsMock } from "@/features/reports/hooks/useReportsMock"
import { useEquipmentCatalog, useProducts } from "@/features/products/hooks/useProductsCatalog"
import { useRouter } from "next/navigation"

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
import { cn } from "@/lib/utils"
import { Search, RefreshCw } from "lucide-react"

const summaryData = [
  { label: "Tổng lệnh SX", value: "13", color: "text-primary" },
  { label: "SL thực tế", value: "20,100", color: "text-status-running" },
  { label: "Số lượng NG", value: "155", color: "text-status-idle" },
  { label: "OEE Trung bình", value: "59%", color: "text-primary" },
  { label: "Hiệu suất TB", value: "80%", color: "text-status-running" },
  { label: "Tỷ lệ NG TB", value: "8%", color: "text-status-stopped" },
]

export default function ProductionReportPage() {
  const router = useRouter()
  const { data: productionReports = [] } = useProductionReportsMock()
  const { data: equipment = [] } = useEquipmentCatalog()
  const { data: products = [] } = useProducts()
  const [filters, setFilters] = useState({
    keyword: "",
    jobId: "all",
    productId: "all",
    status: "all",
    equipmentId: "all",
    fromDate: "2024-09-25",
    toDate: "2024-09-25",
  })

  return (
    <>
      <div className="space-y-6">
        {/* Filters */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Thông tin chi tiết</h2>
          
          <div className="grid grid-cols-6 gap-4 mb-4">
            <div className="col-span-2">
              <label className="text-sm font-medium text-muted-foreground">Tìm kiếm từ khóa</label>
              <Input
                placeholder="Nhập từ khóa..."
                value={filters.keyword}
                onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Mã JobID</label>
              <Select value={filters.jobId} onValueChange={(v) => setFilters({ ...filters, jobId: v })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Mã JobID --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">-- Mã JobID --</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Mã sản phẩm</label>
              <Select value={filters.productId} onValueChange={(v) => setFilters({ ...filters, productId: v })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Mã sản phẩm --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">-- Mã sản phẩm --</SelectItem>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Trạng thái LSX</label>
              <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Trạng thái --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">-- Trạng thái --</SelectItem>
                  <SelectItem value="pending">Chờ thực hiện</SelectItem>
                  <SelectItem value="in-progress">Đang thực hiện</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Mã thiết bị</label>
              <Select value={filters.equipmentId} onValueChange={(v) => setFilters({ ...filters, equipmentId: v })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Mã thiết bị --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">-- Mã thiết bị --</SelectItem>
                  {equipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>{eq.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium text-muted-foreground">Thời gian</label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  type="date"
                  value={filters.fromDate}
                  onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  type="date"
                  value={filters.toDate}
                  onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
                />
              </div>
            </div>
            <div className="col-span-2 flex items-end gap-2">
              <Button variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Đặt lại
              </Button>
              <Button className="bg-primary">
                <Search className="h-4 w-4 mr-2" />
                Truy vấn
              </Button>
            </div>
          </div>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-6 gap-4">
          {summaryData.map((item, index) => (
            <Card key={index} className={cn("p-4 text-center border-t-4", item.color.replace("text-", "border-t-"))}>
              <div className={cn("text-3xl font-bold", item.color)}>{item.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{item.label}</div>
            </Card>
          ))}
        </div>

        {/* Data Table */}
        <Card>
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">Danh sách báo cáo sản xuất</h2>
            <span className="text-sm text-muted-foreground">{productionReports.length} bản ghi</span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>STT</TableHead>
                  <TableHead>NGÀY SX</TableHead>
                  <TableHead>MÃ JOBID</TableHead>
                  <TableHead>MÃ SẢN PHẨM</TableHead>
                  <TableHead>SL MỤC TIÊU</TableHead>
                  <TableHead>CÔNG ĐOẠN</TableHead>
                  <TableHead>THIẾT BỊ</TableHead>
                  <TableHead>SL THỰC TẾ</TableHead>
                  <TableHead>SỐ LƯỢNG NG</TableHead>
                  <TableHead>TG BẮT ĐẦU</TableHead>
                  <TableHead>TG KẾT THÚC</TableHead>
                  <TableHead>TG MÁY CHẠY</TableHead>
                  <TableHead>TỶ LỆ MÁY CHẠY</TableHead>
                  <TableHead>OEE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productionReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>{report.stt}</TableCell>
                    <TableCell>{report.date}</TableCell>
                    <TableCell>
                      <button
                        onClick={() => router.push(`/production/update?jobId=${report.jobId}`)}
                        className="text-primary font-medium hover:underline cursor-pointer hover:text-primary/80 transition-colors"
                      >
                        {report.jobId}
                      </button>
                    </TableCell>
                    <TableCell>{report.productCode}</TableCell>
                    <TableCell className="font-medium">{report.targetQty.toLocaleString()}</TableCell>
                    <TableCell>
                      <span className="px-2 py-1 bg-status-idle/15 text-status-idle rounded text-xs font-medium">
                        {report.process}
                      </span>
                    </TableCell>
                    <TableCell>{report.equipment}</TableCell>
                    <TableCell className="text-status-running font-medium">{report.actualQty}</TableCell>
                    <TableCell className="text-status-stopped font-medium">{report.ngQty}</TableCell>
                    <TableCell>{report.startTime}</TableCell>
                    <TableCell>{report.endTime}</TableCell>
                    <TableCell>{report.runTime}</TableCell>
                    <TableCell>
                      <span className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        report.runRate >= 90 ? "bg-status-running/15 text-status-running" :
                        report.runRate >= 70 ? "bg-status-idle/15 text-status-idle" :
                        "bg-status-stopped/15 text-status-stopped"
                      )}>
                        {report.runRate}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        report.oee >= 70 ? "bg-status-running/15 text-status-running" :
                        report.oee >= 50 ? "bg-status-idle/15 text-status-idle" :
                        "bg-status-stopped/15 text-status-stopped"
                      )}>
                        {report.oee}%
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
