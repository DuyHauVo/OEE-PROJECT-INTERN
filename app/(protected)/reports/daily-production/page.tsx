"use client"

import { useState, useMemo } from "react"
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
import { Download, Printer, ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useProductionStore } from "@/features/production/store/production.store"
import { useEquipmentCatalog, useProducts } from "@/features/products/hooks/useProductsCatalog"

export default function DailyProductionReportPage() {
  const { assignmentTasks } = useProductionStore()
  const { data: equipment = [] } = useEquipmentCatalog()
  const { data: products = [] } = useProducts()

  // Get first equipment and product as defaults to avoid empty string in Select values
  const firstEquipment = equipment[0]?.id || "1"
  const firstProduct = products[0]?.code || "SP001"
  
  const [filters, setFilters] = useState({
    keyword: "",
    jobId: "",
    productCode: firstProduct,
    status: "pending",
    equipmentId: firstEquipment,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  })

  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  // Get distinct JobIDs sorted by newest first
  const jobIdList = useMemo(() => {
    const uniqueJobsMap = new Map()
    assignmentTasks
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
      .forEach(task => {
        if (task.jobId && task.jobId.trim() !== "" && !uniqueJobsMap.has(task.jobId)) {
          uniqueJobsMap.set(task.jobId, task)
        }
      })
    return Array.from(uniqueJobsMap.values())
  }, [assignmentTasks])

  // Get products for selected JobID
  const productsBySelectedJob = useMemo(() => {
    if (!filters.jobId) return []
    const selectedTask = assignmentTasks.find(task => task.jobId === filters.jobId)
    if (!selectedTask) return []
    // Return products related to this job
    return products.filter(p => p.code === selectedTask.productCode || p.id === selectedTask.productId)
  }, [assignmentTasks, filters.jobId])

  // Get selected job task data (for auto-filling)
  const selectedJobTask = useMemo(() => {
    if (!filters.jobId) return null
    return assignmentTasks.find(task => task.jobId === filters.jobId)
  }, [assignmentTasks, filters.jobId])

  // Auto-filled product code from selected JobID
  const autoFilledProductCode = useMemo(() => {
    if (!selectedJobTask) return ""
    return selectedJobTask.productCode || ""
  }, [selectedJobTask])

  // Filter data based on all filters
  const filteredData = useMemo(() => {
    let results = assignmentTasks

    // Filter by date range
    if (filters.startDate || filters.endDate) {
      results = results.filter(task => {
        const taskDate = new Date(task.startDate).toISOString().split('T')[0]
        const startDate = filters.startDate
        const endDate = filters.endDate

        if (startDate && taskDate < startDate) return false
        if (endDate && taskDate > endDate) return false
        return true
      })
    }

    // Filter by JobID if selected
    if (filters.jobId) {
      results = results.filter(task => task.jobId === filters.jobId)
    }

    // Filter by product code if selected
    if (filters.productCode) {
      results = results.filter(task => task.productCode === filters.productCode)
    }

    // Filter by status
    if (filters.status) {
      results = results.filter(task => task.status === filters.status)
    }

    // Filter by equipment if selected
    if (filters.equipmentId) {
      results = results.filter(task => task.equipmentId === filters.equipmentId)
    }

    // Filter by keyword (search in jobId, productCode, equipmentName)
    if (filters.keyword) {
      const keyword = filters.keyword.toLowerCase()
      results = results.filter(task =>
        task.jobId.toLowerCase().includes(keyword) ||
        task.productCode.toLowerCase().includes(keyword) ||
        task.equipmentName.toLowerCase().includes(keyword)
      )
    }

    return results
  }, [assignmentTasks, filters])

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize))
  const startIdx = (currentPage - 1) * pageSize
  const visibleData = filteredData.slice(startIdx, startIdx + pageSize)

  const handleReset = () => {
    setFilters({
      keyword: "",
      jobId: "",
      productCode: "",
      status: "",
      equipmentId: "",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    })
    setCurrentPage(1)
  }

  const handleQuery = () => {
    setCurrentPage(1)
  }

  // Calculate summary metrics
  const totalOrders = filteredData.length
  const totalQuantity = filteredData.reduce((sum, item) => sum + item.quantity, 0)

  // Calculate detailed statistics for the table
  const statisticsData = useMemo(() => {
    let totalActualQuantity = 0
    let totalNGQuantity = 0
    let totalOEE = 0
    let totalPerformance = 0
    let totalNGRate = 0

    filteredData.forEach(item => {
      const actualQuantity = item.quantity * 0.85
      const ngQuantity = Math.floor(actualQuantity * 0.05)
      const startTime = new Date(`${item.startDate} 08:00`)
      const endTime = new Date(`${item.startDate} 16:30`)
      const machineRunTimeMs = endTime.getTime() - startTime.getTime()
      const machineRunTimeHours = machineRunTimeMs / (1000 * 60 * 60)

      const standardTimeStr = item.standardTime ?? '0:0:0'
      const [hours, minutes, seconds] = standardTimeStr.split(':').map(Number)
      const standardTimeHours = hours + minutes / 60 + seconds / 3600

      const availability = (machineRunTimeHours / 8) * 100
      const performance = (actualQuantity / item.quantity) * 100
      const quality = ((actualQuantity - ngQuantity) / actualQuantity) * 100 || 0
      const oee = (availability * performance * quality) / 10000
      const ngRate = ((ngQuantity / actualQuantity) * 100) || 0

      totalActualQuantity += actualQuantity
      totalNGQuantity += ngQuantity
      totalOEE += oee
      totalPerformance += performance
      totalNGRate += ngRate
    })

    const count = filteredData.length || 1
    return {
      totalOrders: filteredData.length,
      totalActualQuantity: Math.floor(totalActualQuantity),
      totalNGQuantity: Math.floor(totalNGQuantity),
      avgOEE: totalOEE / count,
      avgPerformance: totalPerformance / count,
      avgNGRate: totalNGRate / count
    }
  }, [filteredData])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700 border-green-300"
      case "in-progress":
        return "bg-amber-100 text-amber-700 border-amber-300"
      case "pending":
        return "bg-gray-100 text-gray-600 border-gray-300"
      default:
        return "bg-gray-100 text-gray-700 border-gray-300"
    }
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

        {/* Filter Section - Consolidated 2-Row Layout */}
        <Card className="p-4 bg-white rounded-xl shadow-sm mb-6 sticky top-0 z-10">
          <h3 className="text-xs font-semibold uppercase tracking-wide mb-4 text-muted-foreground">
            Bộ lọc
          </h3>

          {/* Row 1: JobID Search + Equipment + Product + Status */}
          <div className="grid grid-cols-12 gap-3 mb-3">
            {/* JobID Search - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <Input
                placeholder="Tìm kiếm JobID..."
                value={filters.keyword}
                onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
                className="text-sm h-9"
              />
            </div>

            {/* Equipment - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <Select 
                value={filters.equipmentId} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, equipmentId: value }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Mã thiết bị" />
                </SelectTrigger>
                <SelectContent>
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
              <Select 
                value={filters.productCode} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, productCode: value }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
                </SelectTrigger>
                <SelectContent>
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

            {/* Status - 3 columns */}
            <div className="col-span-12 md:col-span-3">
              <Select 
                value={filters.status} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Chờ xử lý</SelectItem>
                  <SelectItem value="in-progress">Đang thực hiện</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 2: Date Range + Action Buttons */}
          <div className="grid grid-cols-12 gap-3">
            {/* Start Date - 3 columns */}
            <div className="col-span-6 md:col-span-3">
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                className="text-sm h-9"
              />
            </div>

            {/* End Date - 3 columns */}
            <div className="col-span-6 md:col-span-3">
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                className="text-sm h-9"
              />
            </div>

            {/* Action Buttons - 6 columns, right-aligned */}
            <div className="col-span-12 md:col-span-6 flex gap-2 justify-end">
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

        {/* Statistics Cards - MOVED DOWN */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Total Production Orders */}
          <Card className="p-4 border-l-4 border-l-slate-500">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tổng lệnh SX</p>
              <p className="text-2xl font-bold text-slate-700">{statisticsData.totalOrders.toLocaleString('vi-VN')}</p>
              <p className="text-xs text-muted-foreground">Tổng số dòng</p>
            </div>
          </Card>

          {/* Total Actual Quantity */}
          <Card className="p-4 border-l-4 border-l-green-500">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SL Thực tế</p>
              <p className="text-2xl font-bold text-green-600">{statisticsData.totalActualQuantity.toLocaleString('vi-VN')}</p>
              <p className="text-xs text-muted-foreground">Tổng sản lượng</p>
            </div>
          </Card>

          {/* Total Defect Quantity */}
          <Card className="p-4 border-l-4 border-l-red-500">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SL NG</p>
              <p className="text-2xl font-bold text-red-600">{statisticsData.totalNGQuantity.toLocaleString('vi-VN')}</p>
              <p className="text-xs text-muted-foreground">Sản phẩm lỗi</p>
            </div>
          </Card>

          {/* Average OEE */}
          <Card className="p-4 border-l-4 border-l-orange-500">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">OEE TB</p>
              <p className="text-2xl font-bold text-orange-600">{statisticsData.avgOEE.toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground">Trung bình</p>
            </div>
          </Card>

          {/* Average Performance */}
          <Card className="p-4 border-l-4 border-l-blue-500">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Hiệu suất TB</p>
              <p className="text-2xl font-bold text-blue-600">{statisticsData.avgPerformance.toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground">Trung bình</p>
            </div>
          </Card>

          {/* Average NG Rate */}
          <Card className="p-4 border-l-4 border-l-red-600">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tỷ lệ NG TB</p>
              <p className="text-2xl font-bold text-red-600">{statisticsData.avgNGRate.toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground">Trung bình</p>
            </div>
          </Card>
        </div>

        {/* Data Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-muted/50 z-10">
                <TableRow>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap w-8">STT</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap">Ngày SX</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap">Mã Job</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap">Mã SP</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">Mục tiêu</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap">CĐoạn</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap">Máy</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">TTế</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">NG</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-center">BĐầu</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-center">KThúc</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">Chạy(h)</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">A(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">P(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap text-right">Q(%)</TableHead>
                  <TableHead className="px-2 py-2 text-[11px] font-semibold uppercase whitespace-nowrap min-w-28">OEE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={16} className="text-center py-8 text-muted-foreground">
                      Không có dữ liệu phù hợp
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleData.map((item, idx) => {
                    // Calculate metrics
                    const startDate = new Date(item.startDate)
                    const actualQuantity = item.quantity * 0.85 // Sample: 85% of target
                    const ngQuantity = Math.floor(actualQuantity * 0.05) // Sample: 5% NG rate
                    const startTime = new Date(`${item.startDate} 08:00`)
                    const endTime = new Date(`${item.startDate} 16:30`)
                    const machineRunTimeMs = endTime.getTime() - startTime.getTime()
                    const machineRunTimeHours = machineRunTimeMs / (1000 * 60 * 60)
                    
                    // Parse standardTime (format: HH:MM:SS)
                    const targetQty = item.targetQuantity ?? item.quantity
                    const standardTimeStr = item.standardTime ?? '0:0:0'
                    const [hours, minutes, seconds] = standardTimeStr.split(':').map(Number)
                    const standardTimeHours = hours + minutes / 60 + seconds / 3600
                    const plannedTimeHours = targetQty > 0 ? standardTimeHours : 1
                    
                    // Calculate OEE components
                    const availability = (machineRunTimeHours / 8) * 100 // Planned 8-hour shift
                    const performance = (actualQuantity / targetQty) * 100
                    const quality = ((actualQuantity - ngQuantity) / actualQuantity) * 100 || 0
                    const oee = (availability * performance * quality) / 10000
                    
                    const statusMap: Record<string, string> = {
                      "pending": "Chờ xử lý",
                      "in-progress": "Đang thực hiện",
                      "completed": "Hoàn thành"
                    }

                    const statusBadgeColor = item.status === 'completed' 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-blue-100 text-blue-700'

                    return (
                      <TableRow
                        key={`row-${startIdx + idx}`}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="px-2 py-1.5 text-[11px] font-medium text-center">{startIdx + idx + 1}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] whitespace-nowrap">{startDate.toLocaleDateString('vi-VN')}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] font-medium whitespace-nowrap">{item.jobId}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] whitespace-nowrap">{item.productCode}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right">{item.quantity.toLocaleString()}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] whitespace-nowrap truncate max-w-28" title={item.process}>{item.process}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] whitespace-nowrap truncate max-w-28" title={item.equipmentName}>{item.equipmentName}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right font-semibold text-blue-600">{Math.floor(actualQuantity).toLocaleString()}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right text-red-600 font-semibold">{ngQuantity}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-center">{startTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-center">{endTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right">{machineRunTimeHours.toFixed(2)}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right">{availability.toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right">{performance.toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px] text-right">{((ngQuantity / actualQuantity) * 100 || 0).toFixed(1)}</TableCell>
                        <TableCell className="px-2 py-1.5 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <div className="w-full bg-gray-200 rounded-full h-1.5 max-w-14">
                              <div 
                                className={`h-1.5 rounded-full transition-all ${
                                  oee >= 75 ? 'bg-green-500' : oee >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(oee, 100)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold w-8 text-right block">{oee.toFixed(1)}</span>
                          </div>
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
          <div className="text-xs text-muted-foreground">
            Hiển thị {startIdx + 1} đến {Math.min(startIdx + pageSize, filteredData.length)} trong tổng {filteredData.length} kết quả
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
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
              disabled={currentPage === totalPages}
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
