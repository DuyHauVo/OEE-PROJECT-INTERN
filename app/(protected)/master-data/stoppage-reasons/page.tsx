"use client"

import { useState, useMemo, useEffect } from "react"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useStoppageReasons } from "@/features/stoppage-reasons/hooks/useStoppageReasons"
import { useEquipmentCatalog } from "@/features/products/hooks/useProductsCatalog"
import type { StoppageReason } from "@/lib/types"
import { AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const columns: Column<StoppageReason>[] = [
  {
    key: "code",
    header: "MÃ NGUYÊN NHÂN",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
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
        {item.type === "stop" ? "Dừng máy" : "Lỗi"}
      </Badge>
    ),
  },
  {
    key: "equipmentApplied",
    header: "THIẾT BỊ",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

export default function StoppageReasonsPage() {
  const { data: reasonsData } = useStoppageReasons()
  const { data: equipmentData = [] } = useEquipmentCatalog()
  const [reasons, setReasons] = useState<StoppageReason[]>([])

  useEffect(() => {
    if (reasonsData) setReasons(reasonsData)
  }, [reasonsData])

  const formFields: FormField[] = useMemo(
    () => [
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
          { value: "stop", label: "Dừng máy" },
          { value: "error", label: "Lỗi" },
        ],
      },
      {
        key: "equipmentApplied",
        label: "Thiết bị áp dụng",
        type: "select",
        required: true,
        options: equipmentData.map((e) => ({ value: e.name, label: e.name })),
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
    ],
    [equipmentData]
  )

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<StoppageReason | null>(null)
  const [deletingItem, setDeletingItem] = useState<StoppageReason | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: StoppageReason) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: StoppageReason) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    if (editingItem) {
      setReasons((prev) =>
        prev.map((item) =>
          item.id === editingItem.id ? ({ ...item, ...data } as StoppageReason) : item
        )
      )
    } else {
      const newItem: StoppageReason = {
        id: `sr-${Date.now()}`,
        code: String(data.code),
        name: String(data.name),
        type: data.type as "stop" | "error",
        equipmentApplied: String(data.equipmentApplied),
        description: String(data.description || ""),
        status: data.status as "active" | "inactive",
      }
      setReasons((prev) => [...prev, newItem])
    }
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      setReasons((prev) => prev.filter((item) => item.id !== deletingItem.id))
    }
  }

  return (
    <>
      <MasterDataLayout
        title="Nguyên nhân ngừng máy"
        description="Quản lý danh mục dữ liệu cơ bản cho module nguyên nhân ngừng máy trong hệ thống MES"
        icon={AlertTriangle}
        iconColor="bg-status-stopped/15 text-status-stopped"
        totalRecords={reasons.length}
      >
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
      </MasterDataLayout>

      <FormDialog<StoppageReason>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nguyên nhân ngừng máy"
        description="Nhập thông tin nguyên nhân ngừng máy"
        fields={formFields}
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
    </>
  )
}
