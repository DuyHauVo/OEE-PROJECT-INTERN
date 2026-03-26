"use client"

import { useState, useMemo, useEffect } from "react"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useNgReasons } from "@/features/ng-reasons/hooks/useNgReasons"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import type { NGReason } from "@/lib/types"
import { AlertCircle } from "lucide-react"

const columns: Column<NGReason>[] = [
  {
    key: "code",
    header: "MÃ LỖI",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN NGUYÊN NHÂN NG",
  },
  {
    key: "productApplied",
    header: "SẢN PHẨM",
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

export default function NGReasonsPage() {
  const { data: reasonsData } = useNgReasons()
  const { data: products = [] } = useProducts()
  const [reasons, setReasons] = useState<NGReason[]>([])

  useEffect(() => {
    if (reasonsData) setReasons(reasonsData)
  }, [reasonsData])

  const formFields: FormField[] = useMemo(
    () => [
      {
        key: "code",
        label: "Mã lỗi",
        type: "text",
        placeholder: "VD: NG001",
        required: true,
      },
      {
        key: "name",
        label: "Tên nguyên nhân NG",
        type: "text",
        placeholder: "Nhập tên nguyên nhân NG",
        required: true,
      },
      {
        key: "productApplied",
        label: "Sản phẩm áp dụng",
        type: "select",
        required: true,
        options: products.map((p) => ({ value: p.name, label: p.name })),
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
    [products]
  )
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<NGReason | null>(null)
  const [deletingItem, setDeletingItem] = useState<NGReason | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: NGReason) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: NGReason) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    if (editingItem) {
      setReasons((prev) =>
        prev.map((item) =>
          item.id === editingItem.id ? ({ ...item, ...data } as NGReason) : item
        )
      )
    } else {
      const newItem: NGReason = {
        id: `ng-${Date.now()}`,
        code: String(data.code),
        name: String(data.name),
        productApplied: String(data.productApplied),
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
        title="Nguyên nhân NG"
        description="Quản lý danh mục dữ liệu cơ bản cho module nguyên nhân NG trong hệ thống MES"
        icon={AlertCircle}
        iconColor="bg-oee-poor/15 text-oee-poor"
        totalRecords={reasons.length}
      >
        <DataTable
          columns={columns}
          data={reasons}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã lỗi..."
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          exportFileName="nguyen_nhan_ng"
          displayKey="name"
          secondaryKey="code"
        />
      </MasterDataLayout>

      <FormDialog<NGReason>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nguyên nhân NG"
        description="Nhập thông tin nguyên nhân NG"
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

