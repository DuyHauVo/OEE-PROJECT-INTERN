"use client"

import { useEffect, useMemo, useState } from "react"
import { useAssignments } from "@/hooks/use-assignments"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import { useAssets } from "@/features/asset/hooks/useAssets"
import { useProductCycles } from "@/features/asset/hooks/useProductCycles"
import { productCyclesApi } from "@/features/asset/api/product-cycles.api"
import { assignmentsApi } from "@/features/production/api/assignments.api"
import { ASSIGNMENTS_QUERY_KEY } from "@/features/production/hooks/useAssignmentsApi"
import { useProductionStore } from "@/features/production/store/production.store"
import { DeleteDialog } from "@/components/oee/delete-dialog"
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
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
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
import { toast } from "sonner"
import { useQueryClient, useQueries } from "@tanstack/react-query"
import { PRODUCT_CYCLES_QUERY_KEY } from "@/features/asset/hooks/useProductCycles"

export default function ProductionAssignmentPage() {
  const { tasks, pendingTasks, addTask, updateTask, deleteTask } = useAssignments()
  const queryClient = useQueryClient()
  const { createTask } = useProductionStore()
  const { data: assets = [] } = useAssets()
  const { data: products = [] } = useProducts()
  const [viewMode, setViewMode] = useState<"table" | "grid" | "horizontal">("table")
  const [isMobileFormOpen, setIsMobileFormOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    if (typeof window === "undefined") return

    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const handleMediaChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        setViewMode("grid")
      } else {
        setViewMode("table")
      }
    }

    // Thiết lập ban đầu
    handleMediaChange(mediaQuery)

    // Lắng nghe sự kiện thu phóng màn hình
    mediaQuery.addEventListener("change", handleMediaChange)
    return () => mediaQuery.removeEventListener("change", handleMediaChange)
  }, [])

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
  const [duplicateMultiMachineDateRange, setDuplicateMultiMachineDateRange] = useState({
    from: format(new Date(), "yyyy-MM-dd"),
    to: format(new Date(), "yyyy-MM-dd"),
  })
  const [duplicateDateRange, setDuplicateDateRange] = useState({ from: "", to: "" })
  const [duplicateCycle, setDuplicateCycle] = useState("daily")
  const [outputPerDay, setOutputPerDay] = useState("")
  const [eligibleMachineIds, setEligibleMachineIds] = useState<string[]>([])
  const [isLoadingEligibleMachines, setIsLoadingEligibleMachines] = useState(false)
  const [isSubmittingDuplicate, setIsSubmittingDuplicate] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false)
  const [deletingAssignment, setDeletingAssignment] = useState<{ id: string; jobId: string } | null>(
    null
  )
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const { data: productCycles = [] } = useProductCycles(formData.equipmentId || undefined)

  const uniqueAssetIdsInTasks = useMemo(
    () => [...new Set(tasks.map((t) => t.equipmentId))],
    [tasks]
  )

  const productCycleQueries = useQueries({
    queries: uniqueAssetIdsInTasks.map((assetId) => ({
      queryKey: [...PRODUCT_CYCLES_QUERY_KEY, assetId],
      queryFn: () => productCyclesApi.getByAsset(assetId),
      enabled: Boolean(assetId),
    })),
  })

  const cycleInfoByEquipmentProduct = useMemo(() => {
    const map = new Map<string, { cycleTimeSec: number; quantityFactor: number }>()
    uniqueAssetIdsInTasks.forEach((assetId, idx) => {
      const data = productCycleQueries[idx]?.data
      if (!data) return
      for (const c of data) {
        map.set(`${assetId}:${c.productId}`, {
          cycleTimeSec: c.cycleTimeSec,
          quantityFactor: c.quantityFactor ?? 1,
        })
      }
    })
    return map
  }, [uniqueAssetIdsInTasks, productCycleQueries])

  const { data: editDialogProductCycles = [] } = useProductCycles(
    editDialogOpen && editFormData.equipmentId ? editFormData.equipmentId : undefined
  )

  const editCycleInfo = useMemo(() => {
    if (!editFormData.productId) return { cycleTimeSec: 0, quantityFactor: 1 }
    const c = editDialogProductCycles.find((x) => x.productId === editFormData.productId)
    return {
      cycleTimeSec: Number(c?.cycleTimeSec || 0),
      quantityFactor: c?.quantityFactor ?? 1,
    }
  }, [editFormData.productId, editDialogProductCycles])

  const equipment = useMemo(
    () => assets.map((asset) => ({ id: asset.id, code: asset.code, name: asset.name })),
    [assets]
  )
  const eligibleMachines = useMemo(
    () => equipment.filter((eq) => eligibleMachineIds.includes(eq.id)),
    [equipment, eligibleMachineIds]
  )

  useEffect(() => {
    if (!duplicateDialogOpen || duplicateMode !== "multi-machine") return
    if (!formData.productId) {
      setEligibleMachineIds([])
      return
    }

    let isCancelled = false
    setIsLoadingEligibleMachines(true)

    void Promise.all(
      assets.map(async (asset) => {
        try {
          const cycles = await productCyclesApi.getByAsset(asset.id)
          const isEligible = cycles.some(
            (cycle) => cycle.productId === formData.productId && cycle.status === "ACTIVE"
          )
          return isEligible ? asset.id : null
        } catch {
          return null
        }
      })
    )
      .then((ids) => {
        if (isCancelled) return
        setEligibleMachineIds(ids.filter((id): id is string => Boolean(id)))
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingEligibleMachines(false)
      })

    return () => {
      isCancelled = true
    }
  }, [assets, duplicateDialogOpen, duplicateMode, formData.productId])

  useEffect(() => {
    setSelectedMachines((prev) => prev.filter((id) => eligibleMachineIds.includes(id)))
  }, [eligibleMachineIds])

  useEffect(() => {
    setSelectedTaskIds((prev) => prev.filter((id) => tasks.some((task) => task.id === id)))
  }, [tasks])

  const selectedCycleForForm = useMemo(() => {
    if (!formData.productId) return { cycleTimeSec: 0, quantityFactor: null }
    const cycle = productCycles.find((item) => item.productId === formData.productId)
    return {
      cycleTimeSec: Number(cycle?.cycleTimeSec || 0),
      quantityFactor:
        cycle?.quantityFactor !== undefined && cycle?.quantityFactor !== null
          ? Number(cycle.quantityFactor)
          : null,
    }
  }, [formData.productId, productCycles])

  const selectedCycleTimeSec = selectedCycleForForm.cycleTimeSec
  const selectedQuantityFactor = selectedCycleForForm.quantityFactor

  const totalStandardSeconds = useMemo(() => {
    const qty = Number(formData.targetQuantity)
    if (!Number.isFinite(qty) || qty <= 0 || selectedCycleTimeSec <= 0) return 0
    return qty * selectedCycleTimeSec
  }, [formData.targetQuantity, selectedCycleTimeSec])
  const canDuplicate =
    Boolean(formData.equipmentId) &&
    Boolean(formData.productId) &&
    Number(formData.targetQuantity) > 0
  const hasCycleMapping = selectedCycleTimeSec > 0
  const canAssign = canDuplicate && hasCycleMapping

  const estimatedStandardTime = useMemo(() => {
    if (totalStandardSeconds <= 0) return ""
    const hours = Math.floor(totalStandardSeconds / 3600)
    const minutes = Math.floor((totalStandardSeconds % 3600) / 60)
    const seconds = totalStandardSeconds % 60
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`
  }, [totalStandardSeconds])

  // Delete assignment
  const handleDelete = (id: string, jobId: string) => {
    setDeletingAssignment({ id, jobId })
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingAssignment) return
    deleteTask(deletingAssignment.id)
  }

  const handleToggleTaskSelection = (taskId: string, checked: boolean) => {
    setSelectedTaskIds((prev) =>
      checked ? [...new Set([...prev, taskId])] : prev.filter((id) => id !== taskId)
    )
  }

  const handleToggleSelectAll = (checked: boolean) => {
    setSelectedTaskIds(checked ? pendingTasks.map((task) => task.id) : [])
  }

  const handleConfirmBulkDelete = async () => {
    if (selectedTaskIds.length === 0) return
    await Promise.all(selectedTaskIds.map((id) => assignmentsApi.delete(id)))
    await queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    toast.success(`Đã xóa ${selectedTaskIds.length} phân công`)
    setSelectedTaskIds([])
  }

  const buildCycleDates = (
    fromDate: string,
    toDate: string,
    cycle: "daily" | "weekly" | "monthly"
  ): string[] => {
    if (!fromDate || !toDate || fromDate > toDate) return []
    const dates: string[] = []
    const current = new Date(`${fromDate}T00:00:00`)
    const end = new Date(`${toDate}T00:00:00`)

    while (current <= end) {
      dates.push(format(current, "yyyy-MM-dd"))
      if (cycle === "weekly") current.setDate(current.getDate() + 7)
      else if (cycle === "monthly") current.setMonth(current.getMonth() + 1)
      else current.setDate(current.getDate() + 1)
    }

    return dates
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
      "THỜI GIAN TIÊU CHUẨN (GIÂY)",
      "HỆ SỐ SẢN LƯỢNG",
      "NGÀY BẮT ĐẦU",
      "NGÀY KẾT THÚC",
      "TRẠNG THÁI",
    ]

    const rows = pendingTasks.map((item, index) => {
      const cycle = cycleInfoByEquipmentProduct.get(`${item.equipmentId}:${item.productId}`)
      return [
        index + 1,
        item.jobId,
        item.equipmentName,
        item.productCode,
        item.process,
        item.targetQuantity,
        cycle && cycle.cycleTimeSec > 0 ? cycle.cycleTimeSec : "",
        cycle ? cycle.quantityFactor : "",
        item.startDate,
        item.endDate,
        item.status === "in-progress"
          ? "Đang thực hiện"
          : item.status === "completed"
          ? "Hoàn thành"
          : "Chờ thực hiện",
      ]
    })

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

  const handleSubmitAssignment = () => {
    const selectedProduct = products.find((p) => p.id === formData.productId)
    if (!selectedProduct) {
      alert("Vui lòng chọn sản phẩm hợp lệ từ danh sách")
      return
    }

    const selectedEquipment = equipment.find((e) => e.id === formData.equipmentId)

    const newAssignment = {
      id: `assign-${Date.now()}`,
      equipmentId: formData.equipmentId,
      equipmentName: selectedEquipment?.name || `Thiết bị ${formData.equipmentId}`,
      productId: selectedProduct.id,
      productCode: selectedProduct.code,
      process: formData.process || "Gia công",
      targetQuantity: parseInt(formData.targetQuantity) || 0,
      startDate: formData.startDate,
      endDate: formData.endDate,
      standardTime: String(totalStandardSeconds || 0),
      notes: formData.notes,
      status: "pending" as const,
    }

    addTask(newAssignment)

    setFormData({
      equipmentId: "",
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

  const totalPages = Math.ceil(pendingTasks.length / pageSize) || 1
  const startIndex = (currentPage - 1) * pageSize
  const paginatedTasks = pendingTasks.slice(startIndex, startIndex + pageSize)

  return (
    <>
      <div className="space-y-6">
        {/* Page header with weekly plan button */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-3 text-center sm:text-left">
          <h1 className="text-xl font-semibold w-full sm:w-auto">Phân công sản xuất</h1>
          <div className="w-full sm:w-auto flex justify-end">
            <Link href="/production/weekly-plan">
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <CalendarDays className="h-4 w-4" />
                Xem kế hoạch tuần
              </Button>
            </Link>
          </div>
        </div>

        {/* Mobile toggle button for Form */}
        <div className="sm:hidden flex justify-between items-center mb-[-0.5rem]">
           <Button
             variant="outline"
             className="w-full justify-between font-semibold"
             onClick={() => setIsMobileFormOpen(!isMobileFormOpen)}
           >
             Thêm phân công
             <ChevronDown className={cn("h-4 w-4 transition-transform", isMobileFormOpen ? "rotate-180" : "")} />
           </Button>
        </div>

        {/* Form */}
        <div className={cn("bg-card rounded-lg border p-4 sm:p-6", !isMobileFormOpen && "hidden sm:block")}>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-4">
            <div>
              <Label className="text-sm font-medium">Mã nhiệm vụ sản xuất</Label>
              <Input
                value="Tự động sinh sau khi phân công"
                readOnly
                className="mt-1.5 bg-muted"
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
            {/* Product code dropdown - MUST select from existing products */}
            <div>
              <Label className="text-sm font-medium">
                Mã sản phẩm <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.productId}
                onValueChange={(productId) => setFormData({ ...formData, productId })}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] overflow-y-auto">
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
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
                  Đã chọn: {products.find((p) => p.id === formData.productId)?.name}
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
            <div>
              <Label className="text-sm font-medium">
                Thời gian tiêu chuẩn (Giây)
              </Label>
              <Input
                type="text"
                readOnly
                value={selectedCycleTimeSec > 0 ? String(selectedCycleTimeSec) : "—"}
                className="mt-1.5 bg-muted"
              />

            </div>
            <div>
              <Label className="text-sm font-medium">Hệ số sản lượng</Label>
              <Input
                type="text"
                readOnly
                value={selectedQuantityFactor !== null ? String(selectedQuantityFactor) : "—"}
                className="mt-1.5 bg-muted"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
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
              <Label className="text-sm font-medium">Thời gian sản xuất dự kiến (HH:mm:ss)</Label>
              <Input
                type="text"
                placeholder="HH:mm:ss"
                value={estimatedStandardTime}
                readOnly
                className="mt-1.5"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {selectedCycleTimeSec > 0
                  ? `Dựa trên chu kỳ chuẩn: ${selectedCycleTimeSec} giây/SP`
                  : "Chưa có khai báo Sản phẩm & Chu kỳ cho cặp Thiết bị + Sản phẩm"}
              </p>
            </div>
            <div className="col-span-1 sm:col-span-2 lg:col-span-2">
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

          <div className="flex justify-between items-center">
            {!hasCycleMapping && formData.equipmentId && formData.productId && (
              <p className="text-sm text-destructive">
                Chưa có cycle mapping cho cặp Thiết bị + Sản phẩm. Vui lòng khai báo trong tab Sản phẩm & Chu kỳ.
              </p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={!canDuplicate}
                onClick={() => {
                  setDuplicateDialogOpen(true)
                  setDuplicateMode(null)
                  setSelectedMachines([])
                  setOutputPerMachine(formData.targetQuantity || "")
                  setDuplicateMultiMachineDateRange({
                    from: format(new Date(), "yyyy-MM-dd"),
                    to: format(new Date(), "yyyy-MM-dd"),
                  })
                  setDuplicateDateRange({ from: "", to: "" })
                  setDuplicateCycle("daily")
                  setOutputPerDay("")
                }}
              >
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </Button>
              <Button onClick={handleSubmitAssignment} disabled={!canAssign}>
                Phân công
              </Button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-lg border">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border-b gap-4">
            <div className="flex items-center justify-between w-full sm:w-auto">
              <h2 className="text-lg font-semibold">Danh sách phân công</h2>
              <div className="flex sm:hidden items-center border rounded-lg">
                <Button
                  variant={viewMode === "table" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r h-8 px-2"
                  onClick={() => setViewMode("table")}
                >
                  <FileText className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r h-8 px-2"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "horizontal" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none h-8 px-2"
                  onClick={() => setViewMode("horizontal")}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
              <div className="hidden sm:flex items-center border rounded-lg mr-2">
                <Button
                  variant={viewMode === "table" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r h-8 px-2"
                  onClick={() => setViewMode("table")}
                >
                  <FileText className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none border-r h-8 px-2"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "horizontal" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none h-8 px-2"
                  onClick={() => setViewMode("horizontal")}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2 h-8">
                <Download className="h-4 w-4" />
                Xuất CSV
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="h-8 whitespace-nowrap"
                disabled={selectedTaskIds.length === 0}
                onClick={() => setBulkDeleteDialogOpen(true)}
              >
                Xóa ({selectedTaskIds.length})
              </Button>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Checkbox
                      checked={pendingTasks.length > 0 && selectedTaskIds.length === pendingTasks.length}
                      onCheckedChange={(checked) => handleToggleSelectAll(Boolean(checked))}
                    />
                  </TableHead>
                  <TableHead>STT</TableHead>
                  <TableHead>MÃ NHIỆM VỤ</TableHead>
                  <TableHead>MÃ THIẾT BỊ</TableHead>
                  <TableHead>MÃ SẢN PHẨM</TableHead>
                  <TableHead>CÔNG ĐOẠN</TableHead>
                  <TableHead>SẢN LƯỢNG</TableHead>
                  <TableHead>THỜI GIAN TIÊU CHUẨN (GIÂY)</TableHead>
                  <TableHead>HỆ SỐ SẢN LƯỢNG</TableHead>
                  <TableHead>NGÀY BẮT ĐẦU</TableHead>
                  <TableHead>NGÀY KẾT THÚC</TableHead>
                  <TableHead>TRẠNG THÁI</TableHead>
                  <TableHead>THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedTasks.map((item, index) => {
                  const taskCycle = cycleInfoByEquipmentProduct.get(
                    `${item.equipmentId}:${item.productId}`
                  )
                  return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedTaskIds.includes(item.id)}
                        onCheckedChange={(checked) =>
                          handleToggleTaskSelection(item.id, Boolean(checked))
                        }
                      />
                    </TableCell>
                    <TableCell>{startIndex + index + 1}</TableCell>
                    <TableCell>
                      <span className="text-primary font-medium">{item.jobId}</span>
                    </TableCell>
                    <TableCell>{item.equipmentName}</TableCell>
                    <TableCell>{item.productCode}</TableCell>
                    <TableCell>{item.process}</TableCell>
                    <TableCell className="font-medium">
                      {item.targetQuantity.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {taskCycle && taskCycle.cycleTimeSec > 0 ? taskCycle.cycleTimeSec : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {taskCycle ? taskCycle.quantityFactor : "—"}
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
                          onClick={() => handleDelete(item.id, item.jobId)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Xóa
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
              {paginatedTasks.map((item) => {
                const taskCycle = cycleInfoByEquipmentProduct.get(
                  `${item.equipmentId}:${item.productId}`
                )
                return (
                <div key={item.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="mb-2">
                        <Checkbox
                          checked={selectedTaskIds.includes(item.id)}
                          onCheckedChange={(checked) =>
                            handleToggleTaskSelection(item.id, Boolean(checked))
                          }
                        />
                      </div>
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
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">
                        THỜI GIAN TIÊU CHUẨN (GIÂY)
                      </div>
                      <div className="font-medium tabular-nums">
                        {taskCycle && taskCycle.cycleTimeSec > 0 ? taskCycle.cycleTimeSec : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">HỆ SỐ SẢN LƯỢNG</div>
                      <div className="font-medium tabular-nums">
                        {taskCycle ? taskCycle.quantityFactor : "—"}
                      </div>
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
                      onClick={() => handleDelete(item.id, item.jobId)}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Xóa
                    </Button>
                  </div>
                </div>
                )
              })}
            </div>
          )}

          {/* Horizontal View */}
          {viewMode === "horizontal" && (
            <div className="space-y-2 p-4">
              {paginatedTasks.map((item, index) => {
                const taskCycle = cycleInfoByEquipmentProduct.get(
                  `${item.equipmentId}:${item.productId}`
                )
                return (
                <div
                  key={item.id}
                  className="border rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between hover:bg-muted/50 transition-colors gap-4"
                >
                  <div className="flex flex-wrap items-center gap-4 flex-1 w-full sm:w-auto">
                    <Checkbox
                      checked={selectedTaskIds.includes(item.id)}
                      onCheckedChange={(checked) =>
                        handleToggleTaskSelection(item.id, Boolean(checked))
                      }
                    />
                    <div className="text-sm font-medium text-muted-foreground min-w-fit">
                      {startIndex + index + 1}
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
                    <div className="min-w-28">
                      <div className="text-xs text-muted-foreground mb-1">TG CHUẨN (GIÂY)</div>
                      <div className="text-sm tabular-nums">
                        {taskCycle && taskCycle.cycleTimeSec > 0 ? taskCycle.cycleTimeSec : "—"}
                      </div>
                    </div>
                    <div className="min-w-24">
                      <div className="text-xs text-muted-foreground mb-1">HỆ SỐ SL</div>
                      <div className="text-sm tabular-nums">
                        {taskCycle ? taskCycle.quantityFactor : "—"}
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
                      onClick={() => handleDelete(item.id, item.jobId)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {pendingTasks.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t text-sm text-muted-foreground gap-4">
              <div className="text-center sm:text-left">
                Hiển thị {startIndex + 1} - {Math.min(startIndex + pageSize, pendingTasks.length)} trên tổng số {pendingTasks.length} nhiệm vụ
              </div>
              <div className="flex items-center gap-4 flex-wrap justify-center">
                <div className="flex items-center gap-2">
                  <span>Số lượng/trang:</span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(val) => {
                      setPageSize(Number(val))
                      setCurrentPage(1)
                    }}
                  >
                    <SelectTrigger className="h-8 w-[70px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-2 font-medium">Trang {currentPage}/{totalPages}</span>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <div>
                  <Label className="text-sm font-medium">
                    Thời gian tiêu chuẩn (Giây){" "}
                    <span className="text-muted-foreground font-normal">(chu kỳ chuẩn)</span>
                  </Label>
                  <Input
                    readOnly
                    value={editCycleInfo.cycleTimeSec > 0 ? String(editCycleInfo.cycleTimeSec) : "—"}
                    className="mt-1.5 bg-muted"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Hệ số sản lượng</Label>
                  <Input
                    readOnly
                    value={String(editCycleInfo.quantityFactor)}
                    className="mt-1.5 bg-muted"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Ngày bắt đầu</Label>
                  <Input
                    type="date"
                    value={editFormData.startDate || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, startDate: e.target.value })}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Ngày kết thúc</Label>
                  <Input
                    type="date"
                    value={editFormData.endDate || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, endDate: e.target.value })}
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
                    if (!editItem?.id) return
                    updateTask(editItem.id, {
                      equipmentId: editFormData.equipmentId,
                      targetQuantity: Number(editFormData.targetQuantity) || 0,
                      process: editFormData.process || "",
                      startDate: editFormData.startDate,
                      endDate: editFormData.endDate,
                    })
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
                  {!formData.productId && (
                    <p className="text-sm text-muted-foreground">
                      Vui lòng chọn sản phẩm trước khi chọn máy.
                    </p>
                  )}
                  {formData.productId && isLoadingEligibleMachines && (
                    <p className="text-sm text-muted-foreground">
                      Đang kiểm tra danh sách máy có thể sản xuất sản phẩm đã chọn...
                    </p>
                  )}
                  {formData.productId && !isLoadingEligibleMachines && eligibleMachines.length === 0 && (
                    <p className="text-sm text-destructive">
                      Chưa có máy nào được khai báo Sản phẩm & Chu kỳ cho sản phẩm này.
                    </p>
                  )}
                  {eligibleMachines.map((eq) => (
                    <label
                      key={eq.id}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 border rounded-lg text-sm transition-colors",
                        selectedMachines.includes(eq.id)
                          ? "border-primary bg-primary/5 cursor-pointer"
                          : "border-border hover:bg-muted/50 cursor-pointer"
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
                <Label className="text-sm font-medium">Khoảng thời gian:</Label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  <Input
                    type="date"
                    value={duplicateMultiMachineDateRange.from}
                    onChange={(e) =>
                      setDuplicateMultiMachineDateRange((prev) => ({ ...prev, from: e.target.value }))
                    }
                  />
                  <Input
                    type="date"
                    value={duplicateMultiMachineDateRange.to}
                    onChange={(e) =>
                      setDuplicateMultiMachineDateRange((prev) => ({ ...prev, to: e.target.value }))
                    }
                  />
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
                isSubmittingDuplicate ||
                !duplicateMode ||
                (duplicateMode === "multi-machine" &&
                  (!formData.productId ||
                    isLoadingEligibleMachines ||
                    selectedMachines.length === 0 ||
                    !duplicateMultiMachineDateRange.from ||
                    !duplicateMultiMachineDateRange.to)) ||
                (duplicateMode === "multi-day" &&
                  (!duplicateDateRange.from || !duplicateDateRange.to))
              }
              onClick={async () => {
                setIsSubmittingDuplicate(true)
                try {
                // Validation
                if (!duplicateMode) {
                  alert("Vui lòng chọn chế độ sao chép")
                  return
                }

                if (duplicateMode === "multi-machine" && selectedMachines.length === 0) {
                  alert("Vui lòng chọn ít nhất 1 máy")
                  return
                }
                if (
                  duplicateMode === "multi-machine" &&
                  (!duplicateMultiMachineDateRange.from || !duplicateMultiMachineDateRange.to)
                ) {
                  alert("Vui lòng chọn khoảng thời gian cho chế độ nhiều máy")
                  return
                }

                if (duplicateMode === "multi-day" && (!duplicateDateRange.from || !duplicateDateRange.to)) {
                  alert("Vui lòng chọn khoảng thời gian hợp lệ")
                  return
                }
                if (duplicateMode === "multi-day" && duplicateDateRange.from > duplicateDateRange.to) {
                  alert("Ngày bắt đầu không được lớn hơn ngày kết thúc")
                  return
                }

                if (!formData.productId) {
                  alert("Vui lòng chọn sản phẩm trước khi sao chép")
                  return
                }
                if (duplicateMode === "multi-day" && !formData.equipmentId) {
                  alert("Vui lòng chọn thiết bị cho chế độ sao chép nhiều ngày")
                  return
                }
                const quantityPerDay = outputPerDay
                  ? parseInt(outputPerDay)
                  : parseInt(formData.targetQuantity) || 0
                if (!Number.isFinite(quantityPerDay) || quantityPerDay <= 0) {
                  alert("Sản lượng mỗi ngày phải lớn hơn 0")
                  return
                }

                const newAssignments: any[] = []
                const parentJobId = generateNextJobId(tasks)
                let hasSubmittedDuplicate = false

                if (duplicateMode === "multi-machine") {
                  // CASE 1: Multiple machines doing same task
                  selectedMachines.forEach((machineId) => {
                    const machineInfo = equipment.find((eq) => eq.id === machineId)
                    const childJobId = `${parentJobId}-M${newAssignments.length + 1}`

                    const newAssignment = {
                      id: `assign-${Date.now()}-${machineId}`,
                      jobId: childJobId,
                      parentJobId,
                      equipmentId: machineId,
                      equipmentName: machineInfo?.name || `Thiết bị ${machineId}`,
                      productCode: products.find((p) => p.id === formData.productId)?.code || "",
                      productId: formData.productId,
                      process: formData.process || "Gia công",
                      targetQuantity: outputPerMachine
                        ? parseInt(outputPerMachine)
                        : parseInt(formData.targetQuantity) || 0,
                      startDate: duplicateMultiMachineDateRange.from,
                      endDate: duplicateMultiMachineDateRange.to,
                      status: "pending" as const,
                    }
                    newAssignments.push(newAssignment)
                  })
                  hasSubmittedDuplicate = newAssignments.length > 0
                } else if (duplicateMode === "multi-day") {
                  const cycleDates = buildCycleDates(
                    duplicateDateRange.from,
                    duplicateDateRange.to,
                    duplicateCycle as "daily" | "weekly" | "monthly"
                  )
                  if (cycleDates.length === 0) {
                    alert("Không có ngày hợp lệ để tạo phân công")
                    return
                  }

                  const standardTimeSec = selectedCycleTimeSec > 0 ? quantityPerDay * selectedCycleTimeSec : 0
                  for (const dateStr of cycleDates) {
                    await assignmentsApi.create({
                      parentJobId,
                      assetId: formData.equipmentId,
                      productId: formData.productId,
                      process: formData.process || "Gia công",
                      targetQuantity: quantityPerDay,
                      standardTimeSec,
                      startDate: dateStr,
                      endDate: dateStr,
                      notes: formData.notes,
                    })
                  }
                  await queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
                  toast.success(`Đã tạo ${cycleDates.length} phân công`)
                  hasSubmittedDuplicate = true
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
                }

                if (hasSubmittedDuplicate) {
                  // Reset duplicate dialog state
                  setDuplicateDialogOpen(false)
                  setDuplicateMode(null)
                  setSelectedMachines([])
                  setOutputPerMachine("")
                  setDuplicateMultiMachineDateRange({
                    from: format(new Date(), "yyyy-MM-dd"),
                    to: format(new Date(), "yyyy-MM-dd"),
                  })
                  setDuplicateDateRange({ from: "", to: "" })
                  setOutputPerDay("")
                }
                } finally {
                  setIsSubmittingDuplicate(false)
                }
              }}
            >
              Xác nhận Sao chép
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open)
          if (!open) setDeletingAssignment(null)
        }}
        title={deletingAssignment?.jobId || "phân công"}
        description={
          deletingAssignment
            ? `Bạn có chắc chắn muốn xóa phân công "${deletingAssignment.jobId}"? Hành động này không thể hoàn tác.`
            : undefined
        }
        onConfirm={handleConfirmDelete}
      />
      <DeleteDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
        title={`${selectedTaskIds.length} phân công`}
        description={`Bạn có chắc chắn muốn xóa ${selectedTaskIds.length} phân công đã chọn? Hành động này không thể hoàn tác.`}
        onConfirm={handleConfirmBulkDelete}
      />
    </>
  )
}

