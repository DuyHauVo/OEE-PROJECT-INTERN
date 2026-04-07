'use client'

import React, { useState, useMemo } from "react"
import { Cpu } from "lucide-react"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useMappedAssets, useCreateAsset, useUpdateAsset, useDeleteAsset, type Equipment } from "@/features/asset/hooks/useAssets"
import { useGroupNodes } from "@/features/group-node/hooks/useGroupNodes"
import { EquipmentFormModal } from "@/features/asset/components/EquipmentFormModal"
import { EquipmentDetailModal } from "@/features/asset/components/EquipmentDetailModal"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, type Column } from "@/components/oee/data-table"
import { usePermissions } from "@/features/auth/hooks/usePermissions"
import { Badge } from "@/components/ui/badge"
const columns: Column<Equipment>[] = [
  {
    key: "code",
    header: "MÃ THIẾT BỊ",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN THIẾT BỊ",
  },
  {
    key: "areaName",
    header: "KHU VỰC",
    render: (item) => (
      <span className="flex items-center gap-1">
        <Cpu size={14} className="text-muted-foreground" />
        {item.areaName}
      </span>
    )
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
          item.status === "active"
            ? "text-status-running border-status-running/30 bg-status-running/10"
            : "text-destructive border-destructive/30 bg-destructive/10"
        }
      >
        {item.status === "active" ? "Hoạt động" : "Ngừng hoạt động"}
      </Badge>
    ),
  },
]

export default function EquipmentPage() {
  const [configMachine, setConfigMachine] = useState<Equipment | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Equipment | null>(null)
  const [deletingItem, setDeletingItem] = useState<Equipment | null>(null)

  // Feature hooks
  const { data: equipmentList = [] } = useMappedAssets()
  const { data: rawGroupNodes = [] } = useGroupNodes()
  const createAsset = useCreateAsset()
  const updateAsset = useUpdateAsset()
  const deleteAsset = useDeleteAsset()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")

  // Map GroupNodes to local format
  const productionAreas = useMemo(() => 
    rawGroupNodes.map((n: any) => ({ id: n.id, name: n.name })),
  [rawGroupNodes])

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: Equipment) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDeleteClick = (item: Equipment) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleOpenDetail = (item: Equipment) => {
    setConfigMachine(item)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    const statusRaw = String(data.status || "active").toLowerCase()
    const payload = {
      code: data.code as string,
      name: data.name as string,
      groupNodeId: data.areaId as string | undefined,
      description: (data.description as string) || undefined,
      status: (statusRaw === "inactive" ? "INACTIVE" : "ACTIVE") as "ACTIVE" | "INACTIVE",
    }

    if (editingItem) {
      updateAsset.mutate({ id: editingItem.id, dto: payload })
    } else {
      createAsset.mutate(payload)
    }
    setFormOpen(false)
  }

  const handleConfirmDelete = () => {
    if (deletingItem) {
      deleteAsset.mutate(deletingItem.id)
      setDeleteOpen(false)
      setDeletingItem(null)
      if (configMachine?.id === deletingItem.id) setConfigMachine(null)
    }
  }

  return (
    <>
      <MasterDataLayout
        title="Thiết bị"
        description="Quản lý danh sách thiết bị và cấu hình kết nối IoT"
        icon={Cpu}
        iconColor="bg-violet-500/15 text-violet-600"
        totalRecords={equipmentList.length}
      >
        <DataTable
          columns={columns}
          data={equipmentList}
          searchPlaceholder="Tìm theo tên hoặc mã thiết bị..."
          onAdd={canEdit ? handleAdd : undefined}
          onView={handleOpenDetail}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDeleteClick : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="thiet_bi"
          displayKey="name"
          secondaryKey="code"
          groupBy="areaName"
        />
      </MasterDataLayout>

      <EquipmentFormModal
        isOpen={formOpen}
        setOpen={setFormOpen}
        editingItem={editingItem}
        productionAreas={productionAreas}
        onSave={handleSubmit}
      />

      <EquipmentDetailModal
        item={configMachine!}
        isOpen={!!configMachine}
        onClose={() => setConfigMachine(null)}
        onEdit={(item) => handleEdit(item)}
        canEdit={canEdit}
        canDelete={canDelete}
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleConfirmDelete}
        title="Xóa thiết bị"
        description={`Bạn có chắc muốn xóa thiết bị "${deletingItem?.name}"?`}
      />
    </>
  )
}

