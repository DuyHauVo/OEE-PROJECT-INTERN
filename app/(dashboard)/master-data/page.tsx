"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataTable, StatusBadge, type Column } from "@/components/shared/data-table"
import { FormDialog, type FormField } from "@/components/shared/form-dialog"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import {
  equipment as initialEquipment,
  products as initialProducts,
  productionAreas as initialAreas,
  stoppageReasons as initialStoppageReasons,
  ngReasons as initialNGReasons,
  workShifts as initialWorkShifts,
  workSchedules as initialWorkSchedules,
} from "@/lib/mock-data"
import type {
  Equipment,
  Product,
  ProductionArea,
  StoppageReason,
  NGReason,
  WorkShift,
  WorkSchedule,
} from "@/lib/types"
import { Package, Settings, AlertTriangle, Clock, Calendar, BarChart3, Zap, Wrench, FileText } from "lucide-react"

interface Process {
  id: string
  code: string
  name: string
  description: string
  cycleTime: number
  unit: string
  status: "active" | "inactive"
}

interface ProductionProcess {
  id: string
  code: string
  name: string
  productCode: string
  productName: string
  steps: string
  totalTime: number
  status: "active" | "inactive"
}

const initialProcesses: Process[] = [
  { id: "1", code: "CD001", name: "Phay CNC", description: "Gia công phay trên máy CNC", cycleTime: 120, unit: "giây/sp", status: "active" },
  { id: "2", code: "CD002", name: "Tiện CNC", description: "Gia công tiện trên máy CNC", cycleTime: 90, unit: "giây/sp", status: "active" },
  { id: "3", code: "CD003", name: "Mài", description: "Mài bề mặt chi tiết", cycleTime: 60, unit: "giây/sp", status: "active" },
]

const initialProductionProcesses: ProductionProcess[] = [
  { id: "1", code: "QT001", name: "Quy trình bánh răng côn M4", productCode: "SP001", productName: "Bánh răng côn M4", steps: "Phay → Tiện → Nhiệt luyện → Mài → Kiểm tra", totalTime: 450, status: "active" },
  { id: "2", code: "QT002", name: "Quy trình trục truyền động", productCode: "SP002", productName: "Trục truyền động", steps: "Tiện → Phay → Mài → Kiểm tra", totalTime: 320, status: "active" },
]

// Column definitions for each data type
const equipmentColumns: Column<Equipment>[] = [
  {
    key: "code",
    header: "MÃ THIẾT BỊ",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN THIẾT BỊ" },
  { key: "areaName", header: "KHU VỰC" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const productColumns: Column<Product>[] = [
  {
    key: "code",
    header: "MÃ SẢN PHẨM",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN SẢN PHẨM" },
  { key: "unit", header: "ĐƠN VỊ" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const areaColumns: Column<ProductionArea>[] = [
  {
    key: "code",
    header: "MÃ KHU VỰC",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN KVSX" },
  { key: "description", header: "MÔ TẢ CHI TIẾT" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const stoppageReasonColumns: Column<StoppageReason>[] = [
  {
    key: "code",
    header: "MÃ NGUYÊN NHÂN",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN NGUYÊN NHÂN" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const ngReasonColumns: Column<NGReason>[] = [
  {
    key: "code",
    header: "MÃ NGUYÊN NHÂN",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN NGUYÊN NHÂN" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const workShiftColumns: Column<WorkShift>[] = [
  {
    key: "code",
    header: "MÃ CA",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN CA" },
  { key: "startTime", header: "GIỜ BẮT ĐẦU" },
  { key: "endTime", header: "GIỜ KẾT THÚC" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const workScheduleColumns: Column<WorkSchedule>[] = [
  {
    key: "code",
    header: "MÃ LỊCH",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN LỊCH" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const processColumns: Column<Process>[] = [
  {
    key: "code",
    header: "MÃ CÔNG ĐOẠN",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN CÔNG ĐOẠN" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "cycleTime",
    header: "CYCLE TIME",
    render: (item) => <span>{item.cycleTime} {item.unit}</span>,
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const productionProcessColumns: Column<ProductionProcess>[] = [
  {
    key: "code",
    header: "MÃ QUY TRÌNH",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  { key: "name", header: "TÊN QUY TRÌNH" },
  { key: "productName", header: "SẢN PHẨM" },
  { key: "steps", header: "CÁC CÔNG ĐOẠN", className: "max-w-xs truncate" },
  {
    key: "totalTime",
    header: "TỔNG TG (giây)",
    render: (item) => <span>{item.totalTime}</span>,
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

type TabType = "areas" | "equipment" | "products" | "stoppage" | "ng" | "shifts" | "schedules" | "processes" | "productionProcesses"

export default function MasterDataPage() {
  const [activeTab, setActiveTab] = useState<TabType>("equipment")
  const [equipment, setEquipment] = useState<Equipment[]>(initialEquipment)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [areas, setAreas] = useState<ProductionArea[]>(initialAreas)
  const [stoppageReasons, setStoppageReasons] = useState<StoppageReason[]>(
    initialStoppageReasons
  )
  const [ngReasons, setNGReasons] = useState<NGReason[]>(initialNGReasons)
  const [workShifts, setWorkShifts] = useState<WorkShift[]>(initialWorkShifts)
  const [workSchedules, setWorkSchedules] = useState<WorkSchedule[]>(
    initialWorkSchedules
  )
  const [processes, setProcesses] = useState<Process[]>(initialProcesses)
  const [productionProcesses, setProductionProcesses] = useState<ProductionProcess[]>(
    initialProductionProcesses
  )

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [deletingItem, setDeletingItem] = useState<any>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: any) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: any) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleFormSubmit = (data: any) => {
    if (editingItem) {
      // Update existing
      switch (activeTab) {
        case "equipment":
          setEquipment(equipment.map((e) => (e.id === editingItem.id ? { ...e, ...data } : e)))
          break
        case "products":
          setProducts(products.map((p) => (p.id === editingItem.id ? { ...p, ...data } : p)))
          break
        case "areas":
          setAreas(areas.map((a) => (a.id === editingItem.id ? { ...a, ...data } : a)))
          break
        case "stoppage":
          setStoppageReasons(
            stoppageReasons.map((r) => (r.id === editingItem.id ? { ...r, ...data } : r))
          )
          break
        case "ng":
          setNGReasons(ngReasons.map((r) => (r.id === editingItem.id ? { ...r, ...data } : r)))
          break
        case "shifts":
          setWorkShifts(workShifts.map((s) => (s.id === editingItem.id ? { ...s, ...data } : s)))
          break
        case "schedules":
          setWorkSchedules(
            workSchedules.map((s) => (s.id === editingItem.id ? { ...s, ...data } : s))
          )
          break
        case "processes":
          setProcesses(processes.map((p) => (p.id === editingItem.id ? { ...p, ...data } : p)))
          break
        case "productionProcesses":
          setProductionProcesses(
            productionProcesses.map((pp) => (pp.id === editingItem.id ? { ...pp, ...data } : pp))
          )
          break
      }
    } else {
      // Add new
      const newItem = { ...data, id: Math.random().toString() }
      switch (activeTab) {
        case "equipment":
          setEquipment([...equipment, newItem as Equipment])
          break
        case "products":
          setProducts([...products, newItem as Product])
          break
        case "areas":
          setAreas([...areas, newItem as ProductionArea])
          break
        case "stoppage":
          setStoppageReasons([...stoppageReasons, newItem as StoppageReason])
          break
        case "ng":
          setNGReasons([...ngReasons, newItem as NGReason])
          break
        case "shifts":
          setWorkShifts([...workShifts, newItem as WorkShift])
          break
        case "schedules":
          setWorkSchedules([...workSchedules, newItem as WorkSchedule])
          break
        case "processes":
          setProcesses([...processes, newItem as Process])
          break
        case "productionProcesses":
          setProductionProcesses([...productionProcesses, newItem as ProductionProcess])
          break
      }
    }
  }

  const handleDeleteConfirm = () => {
    switch (activeTab) {
      case "equipment":
        setEquipment(equipment.filter((e) => e.id !== deletingItem.id))
        break
      case "products":
        setProducts(products.filter((p) => p.id !== deletingItem.id))
        break
      case "areas":
        setAreas(areas.filter((a) => a.id !== deletingItem.id))
        break
      case "stoppage":
        setStoppageReasons(stoppageReasons.filter((r) => r.id !== deletingItem.id))
        break
      case "ng":
        setNGReasons(ngReasons.filter((r) => r.id !== deletingItem.id))
        break
      case "shifts":
        setWorkShifts(workShifts.filter((s) => s.id !== deletingItem.id))
        break
      case "schedules":
        setWorkSchedules(workSchedules.filter((s) => s.id !== deletingItem.id))
        break
      case "processes":
        setProcesses(processes.filter((p) => p.id !== deletingItem.id))
        break
      case "productionProcesses":
        setProductionProcesses(productionProcesses.filter((pp) => pp.id !== deletingItem.id))
        break
    }
  }

  const getFormFields = (): FormField[] => {
    switch (activeTab) {
      case "equipment":
        return [
          {
            key: "code",
            label: "Mã thiết bị",
            type: "text",
            placeholder: "VD: TB001",
            required: true,
          },
          {
            key: "name",
            label: "Tên thiết bị",
            type: "text",
            placeholder: "Nhập tên thiết bị",
            required: true,
          },
          {
            key: "areaId",
            label: "Khu vực",
            type: "select",
            required: true,
            options: areas.map((area) => ({
              value: area.id,
              label: area.name,
            })),
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả thiết bị",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "products":
        return [
          {
            key: "code",
            label: "Mã sản phẩm",
            type: "text",
            placeholder: "VD: SP001",
            required: true,
          },
          {
            key: "name",
            label: "Tên sản phẩm",
            type: "text",
            placeholder: "Nhập tên sản phẩm",
            required: true,
          },
          {
            key: "unit",
            label: "Đơn vị tính",
            type: "select",
            required: true,
            options: [
              { value: "Cái", label: "Cái" },
              { value: "Bộ", label: "Bộ" },
              { value: "Kg", label: "Kg" },
              { value: "M", label: "Mét" },
              { value: "Hộp", label: "Hộp" },
            ],
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả sản phẩm",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "areas":
        return [
          {
            key: "code",
            label: "Mã khu vực",
            type: "text",
            placeholder: "VD: KV001",
            required: true,
          },
          {
            key: "name",
            label: "Tên khu vực",
            type: "text",
            placeholder: "Nhập tên khu vực sản xuất",
            required: true,
          },
          {
            key: "description",
            label: "Mô tả chi tiết",
            type: "textarea",
            placeholder: "Nhập mô tả khu vực",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "stoppage":
        return [
          {
            key: "code",
            label: "Mã nguyên nhân",
            type: "text",
            placeholder: "VD: NN001",
            required: true,
          },
          {
            key: "name",
            label: "Tên nguyên nhân",
            type: "text",
            placeholder: "Nhập tên nguyên nhân ngừng máy",
            required: true,
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả chi tiết",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "ng":
        return [
          {
            key: "code",
            label: "Mã nguyên nhân",
            type: "text",
            placeholder: "VD: NG001",
            required: true,
          },
          {
            key: "name",
            label: "Tên nguyên nhân NG",
            type: "text",
            placeholder: "Nhập tên nguyên nhân sản phẩm lỗi",
            required: true,
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả chi tiết",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "shifts":
        return [
          {
            key: "code",
            label: "Mã ca",
            type: "text",
            placeholder: "VD: CA001",
            required: true,
          },
          {
            key: "name",
            label: "Tên ca làm việc",
            type: "text",
            placeholder: "Nhập tên ca",
            required: true,
          },
          {
            key: "startTime",
            label: "Giờ bắt đầu",
            type: "time",
            required: true,
          },
          {
            key: "endTime",
            label: "Giờ kết thúc",
            type: "time",
            required: true,
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "schedules":
        return [
          {
            key: "code",
            label: "Mã lịch",
            type: "text",
            placeholder: "VD: LV001",
            required: true,
          },
          {
            key: "name",
            label: "Tên lịch làm việc",
            type: "text",
            placeholder: "Nhập tên lịch",
            required: true,
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả lịch làm việc",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "processes":
        return [
          {
            key: "code",
            label: "Mã công đoạn",
            type: "text",
            placeholder: "VD: CD001",
            required: true,
          },
          {
            key: "name",
            label: "Tên công đoạn",
            type: "text",
            placeholder: "Nhập tên công đoạn",
            required: true,
          },
          {
            key: "cycleTime",
            label: "Cycle Time",
            type: "number",
            placeholder: "Nhập cycle time",
            required: true,
          },
          {
            key: "unit",
            label: "Đơn vị",
            type: "select",
            required: true,
            options: [
              { value: "giây/sp", label: "Giây/sản phẩm" },
              { value: "giây/mẻ", label: "Giây/mẻ" },
              { value: "phút/sp", label: "Phút/sản phẩm" },
            ],
          },
          {
            key: "description",
            label: "Mô tả",
            type: "textarea",
            placeholder: "Nhập mô tả công đoạn",
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      case "productionProcesses":
        return [
          {
            key: "code",
            label: "Mã quy trình",
            type: "text",
            placeholder: "VD: QT001",
            required: true,
          },
          {
            key: "name",
            label: "Tên quy trình",
            type: "text",
            placeholder: "Nhập tên quy trình",
            required: true,
          },
          {
            key: "productCode",
            label: "Sản phẩm",
            type: "select",
            required: true,
            options: products.map(p => ({
              value: p.code,
              label: `${p.code} - ${p.name}`,
            })),
          },
          {
            key: "steps",
            label: "Các công đoạn",
            type: "textarea",
            placeholder: "VD: Phay → Tiện → Mài → Kiểm tra",
            required: true,
          },
          {
            key: "totalTime",
            label: "Tổng thời gian (giây)",
            type: "number",
            placeholder: "Nhập tổng thời gian",
            required: true,
          },
          {
            key: "status",
            label: "Trạng thái",
            type: "select",
            required: true,
            options: [
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Ngừng hoạt động" },
            ],
          },
        ]
      default:
        return []
    }
  }

  const getCurrentData = () => {
    switch (activeTab) {
      case "equipment":
        return equipment
      case "products":
        return products
      case "areas":
        return areas
      case "stoppage":
        return stoppageReasons
      case "ng":
        return ngReasons
      case "shifts":
        return workShifts
      case "schedules":
        return workSchedules
      case "processes":
        return processes
      case "productionProcesses":
        return productionProcesses
      default:
        return []
    }
  }

  const getCurrentColumns = () => {
    switch (activeTab) {
      case "equipment":
        return equipmentColumns
      case "products":
        return productColumns
      case "areas":
        return areaColumns
      case "stoppage":
        return stoppageReasonColumns
      case "ng":
        return ngReasonColumns
      case "shifts":
        return workShiftColumns
      case "schedules":
        return workScheduleColumns
      case "processes":
        return processColumns
      case "productionProcesses":
        return productionProcessColumns
      default:
        return []
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Quản Lý Dữ Liệu Chính
          </h1>
          <p className="text-muted-foreground mt-2">
            Quản lý tất cả dữ liệu cơ bản của hệ thống sản xuất
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)}>
          <TabsList className="grid grid-cols-7 w-full">
            <TabsTrigger value="areas" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Khu Vực</span>
            </TabsTrigger>
            <TabsTrigger value="equipment" className="gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Thiết Bị</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Sản Phẩm</span>
            </TabsTrigger>
            <TabsTrigger value="stoppage" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Ngừng Máy</span>
            </TabsTrigger>
            <TabsTrigger value="ng" className="gap-2">
              <Zap className="h-4 w-4" />
              <span className="hidden sm:inline">NG</span>
            </TabsTrigger>
            <TabsTrigger value="shifts" className="gap-2">
              <Clock className="h-4 w-4" />
              <span className="hidden sm:inline">Ca Làm</span>
            </TabsTrigger>
            <TabsTrigger value="schedules" className="gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Lịch Làm</span>
            </TabsTrigger>
          </TabsList>

          {["equipment", "products", "areas", "stoppage", "ng", "shifts", "schedules"].map(
            (tab) => (
              <TabsContent key={tab} value={tab} className="mt-6">
                <DataTable
                  columns={getCurrentColumns() as any}
                  data={getCurrentData()}
                  searchPlaceholder={`Tìm kiếm theo tên hoặc mã...`}
                  onAdd={handleAdd}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  displayKey="name"
                  secondaryKey="code"
                />
              </TabsContent>
            )
          )}
        </Tabs>

        <FormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          title={editingItem ? "Chỉnh sửa" : "Thêm mới"}
          fields={getFormFields()}
          initialData={editingItem}
          onSubmit={handleFormSubmit}
          isEditing={!!editingItem}
        />

        <DeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Xác nhận xóa"
          description={`Bạn có chắc chắn muốn xóa "${deletingItem?.name || ""}"?`}
          onConfirm={handleDeleteConfirm}
        />
      </div>
    </AppLayout>
  )
}
