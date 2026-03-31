"use client"

import { useMemo, useState } from "react"
import {
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
} from "@/features/products/hooks/useProductsCatalog"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { Badge } from "@/components/ui/badge"
import type { Product } from "@/lib/types"
import { Package } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"

const columns: Column<Product>[] = [
  {
    key: "code",
    header: "MÃ SẢN PHẨM",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN SẢN PHẨM",
  },
  {
    key: "unit",
    header: "ĐƠN VỊ",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => (
      <Badge
        variant="outline"
        className={
          item.status === "ACTIVE"
            ? "text-status-running border-status-running/30 bg-status-running/10"
            : "text-destructive border-destructive/30 bg-destructive/10"
        }
      >
        {item.status === "ACTIVE" ? "Hoạt động" : "Ngừng hoạt động"}
      </Badge>
    ),
  },
]

const formFields: FormField[] = [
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
      { value: "ACTIVE", label: "Hoạt động" },
      { value: "INACTIVE", label: "Ngừng hoạt động" },
    ],
  },
]

export default function ProductsPage() {
  const { data: productsData } = useProducts()
  const createProductMutation = useCreateProduct()
  const updateProductMutation = useUpdateProduct()
  const deleteProductMutation = useDeleteProduct()
  const products = useMemo(() => productsData ?? [], [productsData])
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Product | null>(null)
  const [deletingItem, setDeletingItem] = useState<Product | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: Product) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: Product) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = async (data: Record<string, unknown>) => {
    const payload = {
      code: String(data.code),
      name: String(data.name),
      unit: String(data.unit),
      description: String(data.description || ""),
      status: (data.status as "ACTIVE" | "INACTIVE") || "ACTIVE",
    }

    if (editingItem) {
      await updateProductMutation.mutateAsync({
        id: editingItem.id,
        dto: payload,
      })
    } else {
      await createProductMutation.mutateAsync(payload)
    }
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      await deleteProductMutation.mutateAsync(deletingItem.id)
      setDeleteOpen(false)
      setDeletingItem(null)
    }
  }

  return (
    <>
      <MasterDataLayout
        title="Sản phẩm"
        description="Quản lý danh mục dữ liệu cơ bản cho module sản phẩm trong hệ thống MES"
        icon={Package}
        iconColor="bg-oee-poor/15 text-oee-poor"
        totalRecords={products.length}
      >
        <DataTable
          columns={columns}
          data={products}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã sản phẩm..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="san_pham"
          displayKey="name"
          secondaryKey="code"
        />
      </MasterDataLayout>

      <FormDialog<Product>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Sản phẩm"
        description="Nhập thông tin sản phẩm"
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

