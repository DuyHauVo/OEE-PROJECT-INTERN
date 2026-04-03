"use client"

import { useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar as DatePickerCalendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
import { ChevronLeft, ChevronRight, Search, Eye, Calendar } from "lucide-react"
import { useEquipmentCatalog, useProducts } from "@/features/products/hooks/useProductsCatalog"
import { useDailyProductionReport } from "@/features/reports/hooks/useDailyProductionReport"
import type { DailyProductionStatus } from "@/features/reports/api/daily-production.api"
import { toDateString } from "@/lib/date-utils"

const ALL_VALUE = "__ALL__"

export default function DailyProductionReportPage() {
  const { data: equipment = [] } = useEquipmentCatalog()
  const { data: products = [] } = useProducts()

  const todayStr = useMemo(() => toDateString(new Date()), [])

  const [filters, setFilters] = useState({
    keyword: "",
    jobId: "",
    productCode: ALL_VALUE,
    equipmentId: ALL_VALUE,
    startDate: todayStr,
    endDate: todayStr,
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)

  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const [datePickerOpen, setDatePickerOpen] = useState(false)
  const selectedRange = useMemo(() => {
    const parseLocal = (dStr: string) => {
      if (!dStr) return undefined
      const [y, m, d] = dStr.split('-').map(Number)
      return new Date(y, m - 1, d)
    }
    return { 
      from: filters.startDate ? parseLocal(filters.startDate) : undefined, 
      to: filters.endDate ? parseLocal(filters.endDate) : undefined 
    }
  }, [filters.startDate, filters.endDate])

  const statusQuery = useMemo(() => {
    return undefined
  }, [])

  const reportParams = useMemo(
    () => ({
      keyword: appliedFilters.keyword || undefined,
      jobId: appliedFilters.jobId || undefined,
      productCode:
        !appliedFilters.productCode || appliedFilters.productCode === ALL_VALUE
          ? undefined
          : appliedFilters.productCode,
      assetId:
        !appliedFilters.equipmentId || appliedFilters.equipmentId === ALL_VALUE
          ? undefined
          : appliedFilters.equipmentId,
      status: statusQuery,
      fromDate: appliedFilters.startDate || undefined,
      toDate: appliedFilters.endDate || undefined,
    }),
    [
      appliedFilters.keyword,
      appliedFilters.jobId,
      appliedFilters.productCode,
      appliedFilters.equipmentId,
      appliedFilters.startDate,
      appliedFilters.endDate,
    ],
  )

  // Auto fetch on page load, re-fetch only when appliedFilters change (via "Truy vấn")
  const reportQuery = useDailyProductionReport(reportParams)

  const report = reportQuery.data
  const allItems = report?.items ?? []
  const total = allItems.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const startIdx = (currentPage - 1) * pageSize
  const visibleData = useMemo(
    () => allItems.slice(startIdx, startIdx + pageSize),
    [allItems, startIdx, pageSize],
  )

  const handleReset = () => {
    const next = {
      keyword: "",
      jobId: "",
      productCode: ALL_VALUE,
      equipmentId: ALL_VALUE,
      startDate: todayStr,
      endDate: todayStr,
    }
    setFilters(next)
    setAppliedFilters(next)
    setCurrentPage(1)
  }

  const handleQuery = () => {
    setAppliedFilters(filters)
    setCurrentPage(1)
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Báo cáo sản xuất hàng ngày</h1>
            <p className="text-sm text-muted-foreground">Thống kê chi tiết các nhiệm vụ sản xuất</p>
          </div>
        </div>

        {/* Filter Section - Consolidated 2-Row Layout */}
        <Card className="p-4 bg-white rounded-xl shadow-sm mb-6 sticky top-0 z-10">
          <h3 className="text-xs font-semibold uppercase tracking-wide mb-4 text-muted-foreground">
            Bộ lọc
          </h3>

          {/* Row 1: JobID Search + Equipment + Product + Date Range */}
          <div className="grid grid-cols-12 gap-3 mb-3">
            {/* JobID Search - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">
                JOBID / Lệnh sản xuất
              </div>
              <Input
                placeholder="Tìm kiếm JobID..."
                value={filters.keyword}
                onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
                className="text-sm h-9"
              />
            </div>

            {/* Equipment - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Thiết bị</div>
              <Select 
                value={filters.equipmentId} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, equipmentId: value }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Mã thiết bị" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>Tất cả</SelectItem>
                  {equipment
                    .filter(eq => eq.id && eq.id.trim() !== "" && eq.code && eq.code.trim() !== "")
                    .map(eq => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.code} - {eq.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Product Code - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Sản phẩm</div>
              <Select 
                value={filters.productCode} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, productCode: value }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>Tất cả</SelectItem>
                  {products
                    .filter(product => product.code && product.code.trim() !== "")
                    .map(product => (
                    <SelectItem key={product.id} value={product.code}>
                      {product.code} - {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-12 md:col-span-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Khoảng ngày</div>
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full h-9 justify-between text-left font-normal text-sm"
                    type="button"
                  >
                    <span>
                      {selectedRange.from
                        ? selectedRange.from.toLocaleDateString("vi-VN")
                        : "--/--/----"}
                      {" - "}
                      {selectedRange.to
                        ? selectedRange.to.toLocaleDateString("vi-VN")
                        : "--/--/----"}
                    </span>
                    <Calendar className="h-4 w-4 text-slate-500" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <DatePickerCalendar
                    mode="range"
                    selected={{ from: selectedRange.from, to: selectedRange.to }}
                    onSelect={(range: any) => {
                      if (!range) {
                        setFilters((prev) => ({ ...prev, startDate: "", endDate: "" }))
                        return
                      }
                      const from = range.from ? toDateString(range.from) : ""
                      const to = range.to ? toDateString(range.to) : ""
                      setFilters((prev) => ({ ...prev, startDate: from, endDate: to }))
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Row 2: Date Range + Action Buttons */}
          <div className="grid grid-cols-12 gap-3">
            {/* Action Buttons - 6 columns, right-aligned */}
            <div className="col-span-12 flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="h-9"
              >
                Đặt lại
              </Button>
              <Button
                size="sm"
                onClick={handleQuery}
                className="gap-1 h-9"
              >
                <Search className="h-3.5 w-3.5" />
                Truy vấn
              </Button>
            </div>
          </div>
        </Card>

        {/* Data Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-muted/50 z-10">
                <TableRow>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap w-8">STT</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap">Ngày SX</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap">Mã Job</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap">Mã sản phẩm</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">Mục tiêu</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap">Công đoạn</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap">Máy</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">SL Thực tế</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right text-violet-600">SL IoT</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">SL Ng</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-center">Bắt đầu</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-center">Kết thúc</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">Chạy(h)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">Dừng(h)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">Chờ(h)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">A(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">P(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-right">Q(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap min-w-28">OEE</TableHead>
                  <TableHead className="px-2 py-2 text-[12px] font-semibold uppercase whitespace-nowrap text-center">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={17} className="text-center py-8 text-muted-foreground">
                      Đang tải dữ liệu...
                    </TableCell>
                  </TableRow>
                ) : reportQuery.isError ? (
                  <TableRow>
                    <TableCell colSpan={19} className="text-center py-8 text-muted-foreground">
                      Không thể tải báo cáo. Vui lòng thử lại.
                    </TableCell>
                  </TableRow>
                ) : visibleData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={19} className="text-center py-8 text-muted-foreground">
                      Không có dữ liệu phù hợp
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleData.map((item, idx) => {
                    const startDate = new Date(item.startTime)
                    const startTime = item.startTime ? new Date(item.startTime) : null
                    const endTime = item.endTime ? new Date(item.endTime) : null
                    const machineRunTimeHours = Number(item.runTimeSec || 0) / 3600
                    const machineStopTimeHours = Number(item.stopTimeSec || 0) / 3600
                    const machineIdleTimeHours = Number(item.idleTimeSec || 0) / 3600
                    const oee = Number(item.oeePct || 0)
                    const availability = Number(item.availabilityPct || 0)
                    const performance = Number(item.performancePct || 0)
                    const quality = Number(item.qualityPct || 0)

                    return (
                      <TableRow
                        key={item.id || `row-${startIdx + idx}`}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="px-2 py-2 text-[12px] font-medium text-center">{startIdx + idx + 1}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] whitespace-nowrap">{startDate.toLocaleDateString('vi-VN')}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] font-medium whitespace-nowrap">{item.jobId}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] whitespace-nowrap">{item.productCode}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right">{Number(item.plannedQuantity || 0).toLocaleString()}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] whitespace-nowrap truncate max-w-28" title={item.process}>{item.process}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] whitespace-nowrap truncate max-w-28" title={item.assetName}>{item.assetName}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right font-semibold text-blue-600">{Number(item.actualQty || 0).toLocaleString()}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right font-semibold text-violet-600">{(item as any).iotQty || "-"}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right text-red-600 font-semibold">{Number(item.ngQty || 0).toLocaleString()}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-center whitespace-nowrap">
                          {startTime ? `${startTime.toLocaleDateString('vi-VN')} ${startTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : "-"}
                        </TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-center whitespace-nowrap">
                          {endTime ? `${endTime.toLocaleDateString('vi-VN')} ${endTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : "-"}
                        </TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right">{machineRunTimeHours.toFixed(2)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right text-orange-600 font-medium">{machineStopTimeHours.toFixed(2)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right text-amber-500 font-medium">{machineIdleTimeHours.toFixed(2)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right">{availability.toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right">{performance.toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px] text-right">{quality.toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-2 text-[12px]">
                          <div className="flex items-center gap-1.5">
                            <div className="w-full bg-gray-200 rounded-full h-1.5 max-w-14">
                              <div 
                                className={`h-1.5 rounded-full transition-all ${
                                  oee >= 75 ? 'bg-green-500' : oee >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(Math.max(oee, 0), 100)}%` }}
                              />
                            </div>
                            <span className="text-[12px] font-bold w-10 text-right block">{oee.toFixed(1)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-2 py-2 text-center">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {}}
                            title="Xem chi tiết"
                          >
                            <Eye className="h-4 w-4 text-slate-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Hiển thị {total === 0 ? 0 : startIdx + 1} đến {Math.min(startIdx + pageSize, total)} trong tổng {total} kết quả
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1 || reportQuery.isFetching}
              className="gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Trước
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = currentPage <= 3 ? i + 1 : currentPage - 2 + i
                if (pageNum <= totalPages) {
                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === currentPage ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-9 h-9 p-0"
                    >
                      {pageNum}
                    </Button>
                  )
                }
                return null
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages || reportQuery.isFetching}
              className="gap-2"
            >
              Sau
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
