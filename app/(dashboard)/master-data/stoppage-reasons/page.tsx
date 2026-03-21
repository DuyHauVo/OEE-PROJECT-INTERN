"use client"

import { useState, useCallback, useEffect } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { masterDataApi } from "@/lib/api/master-data.api"
import type { StoppageReason } from "@/lib/types"
import { AlertTriangle, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useDevices } from "@/features/device/hooks/useDevices"
import { useMemo } from "react"

// Define UI type
interface UIStoppageReason extends StoppageReason {
  id: string
  _id?: string
}

const columns: Column<UIStoppageReason>[] = [
  {
    key: "code",
    header: "MÃ NGUYÊN NHÂN",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  {
    key: "name",
    header: "TÊN NGUYÊN NHÂN",
  },
  {
    key: "type",
    header: "LOẠI",
    render: (item) => (
      <Badge
        variant="outline"
        className={cn(
          "font-normal",
          item.type === "stop"
            ? "text-yellow-700 border-yellow-300 bg-yellow-50"
            : "text-red-700 border-red-300 bg-red-50"
        )}
      >
        {item.type === "stop" ? "Dừng" : "Lỗi"}
      </Badge>
    ),
  },
  {
    key: "equipmentApplied",
    header: "THIẾT BỊ ÁP DỤNG",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
]

// formFields as a constant base template
const FORM_FIELDS_TEMPLATE: FormField[] = [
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
    key: "type",
    label: "Loại",
    type: "select",
    required: true,
    options: [
      { value: "stop", label: "Dừng" },
      { value: "error", label: "Lỗi" },
    ],
  },
  {
    key: "equipmentApplied",
    label: "Thiết bị áp dụng",
    type: "select",
    required: true,
    options: [
      { value: "Tất cả", label: "Tất cả thiết bị" },
    ],
  },
  {
    key: "description",
    label: "Mô tả",
    type: "textarea",
    placeholder: "Nhập mô tả nguyên nhân",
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

export default function StoppageReasonsPage() {
  const [reasons, setReasons] = useState<UIStoppageReason[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<UIStoppageReason | null>(null)
  const [deletingItem, setDeletingItem] = useState<UIStoppageReason | null>(null)

  // Fetch live devices
  const { data: devices = [] } = useDevices()

  // Dynamic form fields
  const dynamicFormFields = useMemo(() => {
    return FORM_FIELDS_TEMPLATE.map(field => {
      if (field.key === "equipmentApplied") {
        return {
          ...field,
          options: [
            { value: "Tất cả", label: "Tất cả thiết bị" },
            ...devices.map(d => ({
              value: d.deviceName,
              label: d.deviceName
            }))
          ]
        }
      }
      return field
    })
  }, [devices])

  const fetchReasons = useCallback(async () => {
    setLoading(true)
    try {
      const data = await masterDataApi.getStoppageReasons()
      const uiData = data.map((item: any) => ({ ...item, id: item._id || item.id })) as UIStoppageReason[]
      setReasons(uiData)
    } catch (e: any) {
      toast.error("Lỗi khi tải nguyên nhân ngừng máy: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReasons()
  }, [fetchReasons])

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: UIStoppageReason) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: UIStoppageReason) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = async (data: any) => {
    try {
      if (editingItem && editingItem._id) {
        await masterDataApi.updateStoppageReason(editingItem._id, data)
        toast.success("Cập nhật nguyên nhân thành công")
      } else {
        await masterDataApi.createStoppageReason(data)
        toast.success("Thêm nguyên nhân mới thành công")
      }
      fetchReasons()
      setFormOpen(false)
    } catch (e: any) {
      // toast.error("Lỗi: " + e.message)
      console.error(e)
    }
  }

  const formDescription = editingItem ? "Cập nhật thông tin nguyên nhân ngừng máy" : "Nhập thông tin nguyên nhân ngừng máy mới"

  const handleConfirmDelete = async () => {
    if (!deletingItem || !deletingItem._id) return
    try {
      await masterDataApi.deleteStoppageReason(deletingItem._id)
      toast.success("Xóa nguyên nhân thành công")
      fetchReasons()
      setDeleteOpen(false)
    } catch (e: any) {
      // toast.error("Lỗi khi xóa: " + e.message)
      console.error(e)
    }
  }

  return (
    <AppLayout>
      <MasterDataLayout
        title="Nguyên nhân ngừng máy"
        description="Quản lý danh mục dữ liệu cơ bản cho module nguyên nhân ngừng máy trong hệ thống MES"
        icon={AlertTriangle}
        iconColor="bg-status-stopped/15 text-status-stopped"
        totalRecords={reasons.length}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu...</span>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={reasons}
            searchPlaceholder="Tìm kiếm theo tên hoặc mã nguyên nhân..."
            onAdd={handleAdd}
            onEdit={handleEdit}
            onDelete={handleDelete}
            exportFileName="nguyen_nhan_dung_may"
            displayKey="name"
            secondaryKey="code"
          />
        )}
      </MasterDataLayout>

      <FormDialog<StoppageReason>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nguyên nhân ngừng máy"
        description={formDescription}
        fields={dynamicFormFields}
        initialData={editingItem || undefined}
        onSubmit={handleSubmit}
        isEditing={!!editingItem}
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingItem?.name || ""}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  )
}
