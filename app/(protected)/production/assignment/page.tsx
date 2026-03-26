"use client"

import { useState } from "react"
import { useAssignments } from "@/hooks/use-assignments"
import { useEquipmentCatalog, useProducts } from "@/features/products/hooks/useProductsCatalog"
import { useProductionStore } from "@/features/production/store/production.store"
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Copy,
  Pencil,
  Trash2,
  FileText,
  CalendarIcon,
  CalendarDays,
  Grid3X3,
  List,
  Download,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { format, parse } from "date-fns"
import { vi } from "date-fns/locale"

export default function ProductionAssignmentPage() {
  const { tasks, addTask, deleteTask } = useAssignments()
  const { createTask } = useProductionStore()
  const { data: equipment = [] } = useEquipmentCatalog()
  const { data: products = [] } = useProducts()
  const [viewMode, setViewMode] = useState<"table" | "grid" | "horizontal">("table")

  // Function to generate next job ID with pattern JOBYYMMDD00x
  const generateNextJobId = (currentList: typeof tasks) => {
    const today = new Date()
    const yymmdd = format(today, "yyMMdd")
    const prefix = `JOB${yymmdd}`

    // Find all existing job IDs with today's date
    const todayJobs = currentList.filter((item) => item.jobId.startsWith(prefix))

    // Extract the last 3 digits and increment
    let maxNumber = 0
    todayJobs.forEach((item) => {
      const lastThreeDigits = parseInt(item.jobId.slice(-3))
      if (!isNaN(lastThreeDigits) && lastThreeDigits > maxNumber) {
        maxNumber = lastThreeDigits
      }
    })

    const nextNumber = String(maxNumber + 1).padStart(3, "0")
    return `${prefix}${nextNumber}`
  }

  const [formData, setFormData] = useState({
    jobId: generateNextJobId(tasks),
    equipmentId: "",
    productId: "",
    targetQuantity: "",
    process: "",
    standardTime: "",
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    notes: "",
  })
  const [editItem, setEditItem] = useState<any>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editFormData, setEditFormData] = useState<any>({})
  const [equipmentSearch, setEquipmentSearch] = useState("")

  // Duplicate dialog state
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false)
  const [duplicateMode, setDuplicateMode] = useState<"multi-machine" | "multi-day" | null>(null)
  const [selectedMachines, setSelectedMachines] = useState<string[]>([])
  const [outputPerMachine, setOutputPerMachine] = useState("")
  const [duplicateDateRange, setDuplicateDateRange] = useState({ from: "", to: "" })
  const [duplicateCycle, setDuplicateCycle] = useState("daily")
  const [outputPerDay, setOutputPerDay] = useState("")

  // Delete assignment
  const handleDelete = (id: string) => {
    deleteTask(id)
  }

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      "STT",
      "MÃ NHIỆM VỤ",
      "MÃ THIẾT BỊ",
      "MÃ SẢN PHẨM",
      "CÔNG ĐOẠN",
      "SẢN LƯỢNG",
      "NGÀY BẮT ĐẦU",
      "NGÀY KẾT THÚC",
      "TRẠNG THÁI",
    ]

    const rows = tasks.map((item, index) => [
      index + 1,
      item.jobId,
      item.equipmentName,
      item.productCode,
      item.process,
      item.targetQuantity,
      item.startDate,
      item.endDate,
      item.status === "in-progress"
        ? "Đang thực hiện"
        : item.status === "completed"
        ? "Hoàn thành"
        : "Chờ thực hiện",
    ])

    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", "danh-sach-phan-cong.csv")
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Validate that submitted product exists in the products list
  const handleSubmitAssignment = () => {
    // Validate: productId must be a valid product code
    const selectedProduct = products.find((p) => p.code === formData.productId)
    if (!selectedProduct) {
      alert("Vui lòng chọn sản phẩm hợp lệ từ danh sách")
      return
    }

    const selectedEquipment = equipment.find((e) => e.id === formData.equipmentId)

    const newAssignment = {
      id: `assign-${Date.now()}`,
      jobId: formData.jobId,
      equipmentId: formData.equipmentId,
      equipmentName: selectedEquipment?.name || `Thiết bị ${formData.equipmentId}`,
      productId: selectedProduct.id,
      productCode: selectedProduct.code,
      process: formData.process || "Gia công",
      targetQuantity: parseInt(formData.targetQuantity) || 0,
      startDate: formData.startDate,
      endDate: formData.endDate,
      standardTime: formData.standardTime,
      notes: formData.notes,
      status: "pending" as const,
    }

    addTask(newAssignment)

    // Reset form with next job ID
    const nextJobId = generateNextJobId([...tasks, newAssignment])
    setFormData({
      jobId: nextJobId,
      equipmentId: "1",
      productId: "",
      targetQuantity: "2000",
      process: "",
      standardTime: "",
      startDate: format(new Date(), "yyyy-MM-dd"),
      endDate: "",
      notes: "",
    })
    setEquipmentSearch("")
  }

  return (
    <>
      <div className="space-y-6">
        {/* Page header with weekly plan button */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Phân công sản xuất</h1>
          <Link href="/production/weekly-plan">
            <Button variant="outline" className="gap-2">
              <CalendarDays className="h-4 w-4" />
              Xem kế hoạch tuần
            </Button>
          </Link>
        </div>

        {/* Form */}
        <div className="bg-card rounded-lg border p-6">
          <div className="grid grid-cols-5 gap-4 mb-4">
            <div>
              <Label className="text-sm font-medium">Mã nhiệm vụ sản xuất</Label>
              <Input
                value={formData.jobId}
                onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Mã thiết bị</Label>
              <Select
                value={formData.equipmentId}
                onValueChange={(v) => {
                  setFormData({ ...formData, equipmentId: v })
                  setEquipmentSearch("")
                }}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Chọn thiết bị từ danh sách" />
                </SelectTrigger>
                <SelectContent>
                  <div className="p-2">
                    <Input
                      placeholder="Tìm theo mã hoặc tên..."
                      value={equipmentSearch}
                      onChange={(e) => setEquipmentSearch(e.target.value)}
                      className="h-8 mb-2"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  {equipment
                    .filter(
                      (eq) =>
                        eq.code.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
                        eq.name.toLowerCase().includes(equipmentSearch.toLowerCase())
                    )
                    .map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-primary">{eq.code}</span>
                          <span className="text-muted-foreground">-</span>
                          <span>{eq.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {formData.equipmentId && (
                <div className="text-xs text-muted-foreground mt-1">
                  Đã chọn: {equipment.find((e) => e.id === formData.equipmentId)?.code} -{" "}
                  {equipment.find((e) => e.id === formData.equipmentId)?.name}
                </div>
              )}
            </div>
            {/* Mã sản phẩm with dropdown - MUST select from existing products */}
            <div>
              <Label className="text-sm font-medium">
                Mã sản phẩm <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.productId}
                onValueChange={(productCode) => {
                  setFormData({ ...formData, productId: productCode })
                }}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.code}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-primary">{product.code}</span>
                        <span className="text-muted-foreground">-</span>
                        <span>{product.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.productId && (
                <div className="text-xs text-muted-foreground mt-1">
                  Đã chọn: {products.find((p) => p.code === formData.productId)?.name}
                </div>
              )}
            </div>
            <div>
              <Label className="text-sm font-medium">Sản lượng mục tiêu</Label>
              <Input
                type="text"
                placeholder="Nhập sản lượng mục tiêu"
                value={formData.targetQuantity}
                onChange={(e) => setFormData({ ...formData, targetQuantity: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 mb-4">
            <div>
              <Label className="text-sm font-medium">Công đoạn</Label>
              <Input
                placeholder="Nhập công đoạn"
                value={formData.process}
                onChange={(e) => setFormData({ ...formData, process: e.target.value })}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Thời gian tiêu chuẩn (giây)</Label>
              <Input
                type="number"
                min={0}
                step={1}
                placeholder="VD: 3920"
                value={formData.standardTime}
                onChange={(e) => setFormData({ ...formData, standardTime: e.target.value })}
                className="mt-1.5"
              />
            </div>
            <div className="col-span-2">
              <Label className="text-sm font-medium">Ngày sản xuất</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "flex-1 justify-start text-left font-normal",
                        !formData.startDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.startDate
                        ? format(parse(formData.startDate, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", {
                            locale: vi,
                          })
                        : "Ngày bắt đầu"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        formData.startDate
                          ? parse(formData.startDate, "yyyy-MM-dd", new Date())
                          : undefined
                      }
                      onSelect={(date) => {
                        if (date) {
                          setFormData({ ...formData, startDate: format(date, "yyyy-MM-dd") })
                        }
                      }}
                      initialFocus
                      locale={vi}
                    />
                  </PopoverContent>
                </Popover>
                <span className="text-muted-foreground">-</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "flex-1 justify-start text-left font-normal",
                        !formData.endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.endDate
                        ? format(parse(formData.endDate, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", {
                            locale: vi,
                          })
                        : "Ngày kết thúc"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        formData.endDate
                          ? parse(formData.endDate, "yyyy-MM-dd", new Date())
                          : undefined
                      }
                      onSelect={(date) => {
                        if (date) {
                          setFormData({ ...formData, endDate: format(date, "yyyy-MM-dd") })
                        }
                      }}
                      initialFocus
                      locale={vi}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <Label className="text-sm font-medium">Ghi chú</Label>
            <Input
              placeholder="Nhập ghi chú"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="mt-1.5"
            />
          </div>

          <div className="flex justify-end items-center">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setDuplicateDialogOpen(true)
                  setDuplicateMode(null)
                  setSelectedMachines([])
                  setOutputPerMachine("")
                  setDuplicateDateRange({ from: "", to: "" })
                  setDuplicateCycle("daily")
                  setOutputPerDay("")
                }}
              >
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </Button>
              <Button onClick={handleSubmitAssignment}>Phân công</Button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-lg border">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">Danh sách phân công</h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center border rounded-lg">
                <Button
                  variant={viewMode === "table" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r"
                  onClick={() => setViewMode("table")}
                  title="Chế độ bảng"
                >
                  <FileText className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r"
                  onClick={() => setViewMode("grid")}
                  title="Chế độ lưới"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "horizontal" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none"
                  onClick={() => setViewMode("horizontal")}
                  title="Chế độ ngang"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2">
                <Download className="h-4 w-4" />
                Xuất CSV
              </Button>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>STT</TableHead>
                  <TableHead>MÃ NHIỆM VỤ</TableHead>
                  <TableHead>MÃ THIẾT BỊ</TableHead>
                  <TableHead>MÃ SẢN PHẨM</TableHead>
                  <TableHead>CÔNG ĐOẠN</TableHead>
                  <TableHead>SẢN LƯỢNG</TableHead>
                  <TableHead>NGÀY BẮT ĐẦU</TableHead>
                  <TableHead>NGÀY KẾT THÚC</TableHead>
                  <TableHead>TRẠNG THÁI</TableHead>
                  <TableHead>THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>
                      <span className="text-primary font-medium">{item.jobId}</span>
                    </TableCell>
                    <TableCell>{item.equipmentName}</TableCell>
                    <TableCell>{item.productCode}</TableCell>
                    <TableCell>{item.process}</TableCell>
                    <TableCell className="font-medium">
                      {item.targetQuantity.toLocaleString()}
                    </TableCell>
                    <TableCell>{item.startDate}</TableCell>
                    <TableCell>{item.endDate}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-normal",
                          item.status === "in-progress"
                            ? "text-status-maintenance border-status-maintenance/30 bg-status-maintenance/10"
                            : item.status === "completed"
                            ? "text-status-running border-status-running/30 bg-status-running/10"
                            : "text-status-idle border-status-idle/30 bg-status-idle/10"
                        )}
                      >
                        {item.status === "in-progress"
                          ? "Đang thực hiện"
                          : item.status === "completed"
                          ? "Hoàn thành"
                          : "Chờ thực hiện"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-status-idle border-status-idle/30 hover:bg-status-idle/10"
                          onClick={() => {
                            setEditItem(item)
                            setEditFormData({ ...item })
                            setEditDialogOpen(true)
                          }}
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          Sửa
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Xóa
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-4 gap-4 p-4">
              {tasks.map((item) => (
                <div key={item.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">MÃ NHIỆM VỤ</div>
                      <div className="text-primary font-medium">{item.jobId}</div>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-normal",
                        item.status === "in-progress"
                          ? "text-status-maintenance border-status-maintenance/30 bg-status-maintenance/10"
                          : item.status === "completed"
                          ? "text-status-running border-status-running/30 bg-status-running/10"
                          : "text-status-idle border-status-idle/30 bg-status-idle/10"
                      )}
                    >
                      {item.status === "in-progress"
                        ? "Đang thực hiện"
                        : item.status === "completed"
                        ? "Hoàn thành"
                        : "Chờ thực hiện"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">MÃ THIẾT BỊ</div>
                      <div className="font-medium">{item.equipmentName}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">MÃ SẢN PHẨM</div>
                      <div className="font-medium">{item.productCode}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">SẢN LƯỢNG</div>
                      <div className="font-medium">
                        {item.targetQuantity.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">CÔNG ĐOẠN</div>
                      <div className="font-medium">{item.process}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm border-t pt-3">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">BẮT ĐẦU</div>
                      <div className="font-medium">{item.startDate}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">KẾT THÚC</div>
                      <div className="font-medium">{item.endDate}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-status-idle border-status-idle/30 hover:bg-status-idle/10"
                      onClick={() => {
                        setEditItem(item)
                        setEditFormData({ ...item })
                        setEditDialogOpen(true)
                      }}
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      Sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Xóa
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Horizontal View */}
          {viewMode === "horizontal" && (
            <div className="space-y-2 p-4">
              {tasks.map((item, index) => (
                <div
                  key={item.id}
                  className="border rounded-lg p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="text-sm font-medium text-muted-foreground min-w-fit">
                      {index + 1}
                    </div>
                    <div className="min-w-32">
                      <div className="text-xs text-muted-foreground mb-1">MÃ NHIỆM VỤ</div>
                      <div className="text-primary font-medium text-sm">{item.jobId}</div>
                    </div>
                    <div className="min-w-32">
                      <div className="text-xs text-muted-foreground mb-1">MÃ THIẾT BỊ</div>
                      <div className="text-sm">{item.equipmentName}</div>
                    </div>
                    <div className="min-w-32">
                      <div className="text-xs text-muted-foreground mb-1">MÃ SẢN PHẨM</div>
                      <div className="text-sm">{item.productCode}</div>
                    </div>
                    <div className="min-w-32">
                      <div className="text-xs text-muted-foreground mb-1">SẢN LƯỢNG</div>
                      <div className="text-sm font-medium">
                        {item.targetQuantity.toLocaleString()}
                      </div>
                    </div>
                    <div className="min-w-40">
                      <div className="text-xs text-muted-foreground mb-1">THỜI HẠN</div>
                      <div className="text-sm">
                        {item.startDate} → {item.endDate}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-normal text-xs",
                        item.status === "in-progress"
                          ? "text-status-maintenance border-status-maintenance/30 bg-status-maintenance/10"
                          : item.status === "completed"
                          ? "text-status-running border-status-running/30 bg-status-running/10"
                          : "text-status-idle border-status-idle/30 bg-status-idle/10"
                      )}
                    >
                      {item.status === "in-progress"
                        ? "Đang thực hiện"
                        : item.status === "completed"
                        ? "Hoàn thành"
                        : "Chờ thực hiện"}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-status-idle border-status-idle/30 hover:bg-status-idle/10"
                      onClick={() => {
                        setEditItem(item)
                        setEditFormData({ ...item })
                        setEditDialogOpen(true)
                      }}
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      Sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa phân công sản xuất</DialogTitle>
            <DialogDescription>Cập nhật thông tin phân công {editItem?.jobId}</DialogDescription>
          </DialogHeader>

          {editItem && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Mã nhiệm vụ</Label>
                  <Input value={editFormData.jobId || ""} readOnly className="mt-1.5 bg-muted" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Mã thiết bị</Label>
                  <Select
                    value={editFormData.equipmentId || ""}
                    onValueChange={(v) => setEditFormData({ ...editFormData, equipmentId: v })}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder="Chọn thiết bị từ danh sách" />
                    </SelectTrigger>
                    <SelectContent>
                      {equipment.map((eq) => (
                        <SelectItem key={eq.id} value={eq.id}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-primary">{eq.code}</span>
                            <span className="text-muted-foreground">-</span>
                            <span>{eq.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-medium">Sản lượng</Label>
                  <Input
                    type="number"
                    value={editFormData.targetQuantity || ""}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, targetQuantity: parseInt(e.target.value) })
                    }
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Công đoạn</Label>
                  <Input
                    value={editFormData.process || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, process: e.target.value })}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Hủy
                </Button>
                <Button
                  className="bg-primary"
                  onClick={() => {
                    setEditDialogOpen(false)
                  }}
                >
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Duplicate Dialog */}
      <Dialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5 text-primary" />
              Sao chép Phân công Sản xuất
            </DialogTitle>
            <DialogDescription>
              Chọn chế độ sao chép nhiệm vụ và cung cấp thông tin cần thiết
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Option 1: Multiple machines for 1 task */}
            <div
              className={cn(
                "p-4 border-2 rounded-lg cursor-pointer transition-colors",
                duplicateMode === "multi-machine"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => setDuplicateMode("multi-machine")}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5",
                    duplicateMode === "multi-machine" ? "border-primary" : "border-muted-foreground/50"
                  )}
                >
                  {duplicateMode === "multi-machine" && (
                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </div>
                <div>
                  <div className="font-medium text-sm">Nhiều máy cùng làm 1 nhiệm vụ</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Phân công cùng 1 nhiệm vụ cho nhiều thiết bị.
                  </div>
                </div>
              </div>
            </div>

            {/* Option 2: 1 machine for multiple days */}
            <div
              className={cn(
                "p-4 border-2 rounded-lg cursor-pointer transition-colors",
                duplicateMode === "multi-day"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => setDuplicateMode("multi-day")}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5",
                    duplicateMode === "multi-day" ? "border-primary" : "border-muted-foreground/50"
                  )}
                >
                  {duplicateMode === "multi-day" && (
                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </div>
                <div>
                  <div className="font-medium text-sm">1 máy làm nhiều ngày khác nhau</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Tạo kế hoạch cho cùng thiết bị trong nhiều khoảng thời gian.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-machine form fields */}
          {duplicateMode === "multi-machine" && (
            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label className="text-sm font-medium">Chọn các máy:</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {equipment.map((eq) => (
                    <label
                      key={eq.id}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer text-sm transition-colors",
                        selectedMachines.includes(eq.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      )}
                    >
                      <Checkbox
                        checked={selectedMachines.includes(eq.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedMachines((prev) => [...prev, eq.id])
                          } else {
                            setSelectedMachines((prev) => prev.filter((id) => id !== eq.id))
                          }
                        }}
                      />
                      <span>{eq.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Sản lượng mỗi máy:</Label>
                <Input
                  placeholder="Để trống = giữ nguyên"
                  value={outputPerMachine}
                  onChange={(e) => setOutputPerMachine(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
          )}

          {/* Multi-day form fields */}
          {duplicateMode === "multi-day" && (
            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label className="text-sm font-medium">Khoảng thời gian:</Label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  <Input
                    type="date"
                    value={duplicateDateRange.from}
                    onChange={(e) =>
                      setDuplicateDateRange((prev) => ({ ...prev, from: e.target.value }))
                    }
                  />
                  <Input
                    type="date"
                    value={duplicateDateRange.to}
                    onChange={(e) =>
                      setDuplicateDateRange((prev) => ({ ...prev, to: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Chu kỳ:</Label>
                <Select value={duplicateCycle} onValueChange={setDuplicateCycle}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Hàng ngày</SelectItem>
                    <SelectItem value="weekly">Hàng tuần</SelectItem>
                    <SelectItem value="monthly">Hàng tháng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Sản lượng mỗi ngày:</Label>
                <Input
                  value={outputPerDay}
                  onChange={(e) => setOutputPerDay(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDuplicateDialogOpen(false)}>
              Hủy
            </Button>
            <Button
              className="bg-primary"
              disabled={
                !duplicateMode ||
                (duplicateMode === "multi-machine" && selectedMachines.length === 0) ||
                (duplicateMode === "multi-day" &&
                  (!duplicateDateRange.from || !duplicateDateRange.to))
              }
              onClick={() => {
                // Validation
                if (!duplicateMode) {
                  alert("Vui lòng chọn chế độ sao chép")
                  return
                }

                if (duplicateMode === "multi-machine" && selectedMachines.length === 0) {
                  alert("Vui lòng chọn ít nhất 1 máy")
                  return
                }

                if (duplicateMode === "multi-day" && (!duplicateDateRange.from || !duplicateDateRange.to)) {
                  alert("Vui lòng chọn khoảng thời gian hợp lệ")
                  return
                }

                const newAssignments: any[] = []

                if (duplicateMode === "multi-machine") {
                  // CASE 1: Multiple machines doing same task
                  selectedMachines.forEach((machineId) => {
                    const machineInfo = equipment.find((eq) => eq.id === machineId)
                    const nextJobId = generateNextJobId([...tasks, ...newAssignments])

                    const newAssignment = {
                      id: `assign-${Date.now()}-${machineId}`,
                      jobId: nextJobId,
                      equipmentId: machineId,
                      equipmentName: machineInfo?.name || `Thiết bị ${machineId}`,
                      productCode: formData.productId,
                      productId: formData.productId,
                      process: formData.process || "Gia công",
                      targetQuantity: outputPerMachine
                        ? parseInt(outputPerMachine)
                        : parseInt(formData.targetQuantity) || 0,
                      startDate: formData.startDate,
                      endDate: formData.endDate,
                      status: "pending" as const,
                    }
                    newAssignments.push(newAssignment)
                  })
                } else if (duplicateMode === "multi-day") {
                  // CASE 2: One machine working different days
                  const startDate = new Date(duplicateDateRange.from)
                  const endDate = new Date(duplicateDateRange.to)
                  let currentDate = new Date(startDate)

                  while (currentDate <= endDate) {
                    const nextJobId = generateNextJobId([...tasks, ...newAssignments])
                    const dateStr = format(currentDate, "yyyy-MM-dd")

                    const newAssignment = {
                      id: `assign-${Date.now()}-${dateStr}`,
                      jobId: nextJobId,
                      equipmentId: formData.equipmentId,
                      equipmentName:
                        equipment.find((e) => e.id === formData.equipmentId)?.name ||
                        `Thiết bị ${formData.equipmentId}`,
                      productCode: formData.productId,
                      productId: formData.productId,
                      process: formData.process || "Gia công",
                      targetQuantity: outputPerDay
                        ? parseInt(outputPerDay)
                        : parseInt(formData.targetQuantity) || 0,
                      startDate: dateStr,
                      endDate: dateStr,
                      status: "pending" as const,
                    }
                    newAssignments.push(newAssignment)

                    // Advance based on cycle
                    if (duplicateCycle === "daily") {
                      currentDate.setDate(currentDate.getDate() + 1)
                    } else if (duplicateCycle === "weekly") {
                      currentDate.setDate(currentDate.getDate() + 7)
                    } else if (duplicateCycle === "monthly") {
                      currentDate.setMonth(currentDate.getMonth() + 1)
                    }
                  }
                }

                // Add all new assignments to local state and Zustand store
                if (newAssignments.length > 0) {
                  newAssignments.forEach((assignment) => {
                    addTask(assignment)
                    // Also add to Zustand store for real-time sync
                    createTask({
                      jobId: assignment.jobId,
                      equipmentId: assignment.equipmentId,
                      equipmentName: assignment.equipmentName,
                      productCode: assignment.productCode,
                      process: assignment.process,
                      targetQuantity: assignment.targetQuantity,
                      startDate: assignment.startDate,
                      endDate: assignment.endDate,
                    })
                  })

                  // Reset form with next job ID
                  const nextJobId = generateNextJobId([...tasks, ...newAssignments])
                  setFormData((prev) => ({ ...prev, jobId: nextJobId }))

                  // Reset duplicate dialog state
                  setDuplicateDialogOpen(false)
                  setDuplicateMode(null)
                  setSelectedMachines([])
                  setOutputPerMachine("")
                  setDuplicateDateRange({ from: "", to: "" })
                  setOutputPerDay("")
                }
              }}
            >
              Xác nhận Sao chép
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

