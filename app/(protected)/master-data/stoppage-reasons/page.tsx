"use client"

import { useMemo, useState } from "react"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import {
  useCreateStoppageReasonMutation,
  useDeleteStoppageReasonMutation,
  useStoppageReasonsQuery,
  useUpdateStoppageReasonMutation,
} from "@/features/stoppage-reasons/hooks/useStoppageReasons"
import { useAssets } from "@/features/asset/hooks/useAssets"
import type { StoppageReason } from "@/lib/types"
import { AlertTriangle } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

function formatEquipmentCell(
  item: StoppageReason,
  assetMap: Map<string, string>,
): string {
  if (item.assetApplyScope === "ALL") return "Tất cả máy"
  const names = item.assetIds
    .map((id) => assetMap.get(id) || id)
    .filter(Boolean)
  if (names.length === 0) return "—"
  if (names.length <= 2) return names.join(", ")
  return `${names.slice(0, 2).join(", ")} +${names.length - 2}`
}

const columns = (
  assetMap: Map<string, string>,
): Column<StoppageReason>[] => [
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
            : "text-red-700 border-red-300 bg-red-50",
        )}
      >
        {item.type === "stop" ? "Chờ" : "Lỗi"}
      </Badge>
    ),
  },
  {
    key: "equipment",
    header: "THIẾT BỊ",
    render: (item) => (
      <span className="text-sm text-slate-700">{formatEquipmentCell(item, assetMap)}</span>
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

export default function StoppageReasonsPage() {
  const { data: reasons = [] } = useStoppageReasonsQuery()
  const { data: assets = [] } = useAssets()
  const createMutation = useCreateStoppageReasonMutation()
  const updateMutation = useUpdateStoppageReasonMutation()
  const deleteMutation = useDeleteStoppageReasonMutation()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")

  const assetMap = useMemo(() => {
    const m = new Map<string, string>()
    assets.forEach((a) => m.set(a.id, `${a.code} — ${a.name}`))
    return m
  }, [assets])

  const formFields: FormField[] = useMemo(
    () => [
      {
        key: "code",
        label: "Mã nguyên nhân",
        type: "text",
        placeholder: "VD: SR001",
        required: true,
      },
      {
        key: "name",
        label: "Tên nguyên nhân",
        type: "text",
        placeholder: "Nhập tên nguyên nhân dừng máy",
        required: true,
      },
      {
        key: "type",
        label: "Loại",
        type: "select",
        required: true,
        options: [
          { value: "stop", label: "Chờ" },
          { value: "error", label: "Lỗi" },
        ],
      },
      {
        key: "assetApplyScope",
        label: "Phạm vi thiết bị",
        type: "select",
        required: true,
        options: [
          { value: "ALL", label: "Tất cả thiết bị" },
          { value: "SPECIFIC", label: "Thiết bị cụ thể" },
        ],
      },
      {
        key: "assetIds",
        label: "Thiết bị áp dụng",
        type: "multiselect",
        required: false,
        options: assets.map((e) => ({ value: e.id, label: `${e.code} — ${e.name}` })),
      },
      {
        key: "description",
        label: "Mô tả",
        type: "textarea",
        placeholder: "Nhập mô tả (nếu có)",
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
    [assets],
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

  const buildDto = (data: Record<string, unknown>) => {
    const scope = data.assetApplyScope as "ALL" | "SPECIFIC"
    const rawIds = data.assetIds
    const assetIds =
      scope === "ALL"
        ? []
        : Array.isArray(rawIds)
          ? (rawIds as string[]).filter(Boolean)
          : []
    return {
      code: String(data.code ?? "").trim(),
      name: String(data.name ?? "").trim(),
      type: (data.type === "error" ? "ERROR" : "STOP") as "STOP" | "ERROR",
      assetApplyScope: scope,
      assetIds,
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
    if (formData.assetApplyScope === "SPECIFIC") {
      const ids = formData.assetIds
      if (!Array.isArray(ids) || ids.length === 0) {
        errs.assetIds =
          "Khi chọn phạm vi thiết bị cụ thể, vui lòng chọn ít nhất một thiết bị."
      }
    }
    return errs
  }

  return (
    <>
      <MasterDataLayout
        title="Nguyên nhân dừng máy"
        description="Danh mục nguyên nhân dừng máy phục vụ MES / OEE"
        icon={AlertTriangle}
        iconColor="bg-status-stopped/15 text-status-stopped"
        totalRecords={reasons.length}
      >
        <DataTable
          columns={columns(assetMap)}
          data={reasons}
          searchPlaceholder="Tìm theo tên hoặc mã..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="stoppage_reasons"
          displayKey="name"
          secondaryKey="code"
        />
      </MasterDataLayout>

      <FormDialog<StoppageReason>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nguyên nhân dừng máy"
        description="Nhập thông tin chi tiết nguyên nhân dừng máy"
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
