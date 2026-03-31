"use client"

import { useMemo, useState } from "react"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import {
  useCreateNgReasonMutation,
  useDeleteNgReasonMutation,
  useNgReasonsQuery,
  useUpdateNgReasonMutation,
} from "@/features/ng-reasons/hooks/useNgReasons"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import type { NGReason } from "@/lib/types"
import { AlertCircle } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"

function formatProductCell(
  item: NGReason,
  productMap: Map<string, string>,
): string {
  if (item.productApplyScope === "ALL") return "Tất cả sản phẩm"
  const names = item.productIds
    .map((id) => productMap.get(id) || id)
    .filter(Boolean)
  if (names.length === 0) return "—"
  if (names.length <= 2) return names.join(", ")
  return `${names.slice(0, 2).join(", ")} +${names.length - 2}`
}

const columns = (
  productMap: Map<string, string>,
): Column<NGReason>[] => [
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
    key: "products",
    header: "SẢN PHẨM",
    render: (item) => (
      <span className="text-sm text-slate-700">{formatProductCell(item, productMap)}</span>
    ),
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
  const { data: reasons = [] } = useNgReasonsQuery()
  const { data: products = [] } = useProducts()
  const createMutation = useCreateNgReasonMutation()
  const updateMutation = useUpdateNgReasonMutation()
  const deleteMutation = useDeleteNgReasonMutation()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")

  const productMap = useMemo(() => {
    const m = new Map<string, string>()
    products.forEach((p) => m.set(p.id, `${p.code} — ${p.name}`))
    return m
  }, [products])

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
        key: "productApplyScope",
        label: "Phạm vi sản phẩm",
        type: "select",
        required: true,
        options: [
          { value: "ALL", label: "Tất cả sản phẩm" },
          { value: "SPECIFIC", label: "Sản phẩm cụ thể" },
        ],
      },
      {
        key: "productIds",
        label: "Sản phẩm áp dụng",
        type: "multiselect",
        required: false,
        options: products.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` })),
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
    [products],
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

  const buildDto = (data: Record<string, unknown>) => {
    const scope = data.productApplyScope as "ALL" | "SPECIFIC"
    const rawIds = data.productIds
    const productIds =
      scope === "ALL"
        ? []
        : Array.isArray(rawIds)
          ? (rawIds as string[]).filter(Boolean)
          : []
    return {
      code: String(data.code ?? "").trim(),
      name: String(data.name ?? "").trim(),
      productApplyScope: scope,
      productIds,
      description: String(data.description ?? "").trim(),
      status: (data.status === "inactive" ? "INACTIVE" : "ACTIVE") as
        | "ACTIVE"
        | "INACTIVE",
    }
  }

  const handleSubmit = async (data: Record<string, unknown>) => {
    const dto = buildDto(data)
    if (editingItem) {
      await updateMutation.mutateAsync({ id: editingItem.id, dto })
    } else {
      await createMutation.mutateAsync(dto)
    }
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      await deleteMutation.mutateAsync(deletingItem.id)
    }
  }

  const crossFieldValidate = (formData: Record<string, unknown>) => {
    const errs: Record<string, string> = {}
    if (formData.productApplyScope === "SPECIFIC") {
      const ids = formData.productIds
      if (!Array.isArray(ids) || ids.length === 0) {
        errs.productIds =
          "Khi chọn phạm vi sản phẩm cụ thể, vui lòng chọn ít nhất một sản phẩm."
      }
    }
    return errs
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
          columns={columns(productMap)}
          data={reasons}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã lỗi..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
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
        crossFieldValidate={crossFieldValidate}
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
