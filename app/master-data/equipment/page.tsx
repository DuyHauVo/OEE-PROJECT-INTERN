'use client'

import React, { useState, useMemo } from "react"
import { Search, Plus } from "lucide-react"
import { AppLayout } from "@/components/oee/app-layout"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useAssets, useCreateAsset, useUpdateAsset, useDeleteAsset } from "@/features/asset/hooks/useAssets"
import { useGroupNodes } from "@/features/group-node/hooks/useGroupNodes"
import { EquipmentTable } from "@/features/asset/components/EquipmentTable"
import { EquipmentFormModal } from "@/features/asset/components/EquipmentFormModal"
import { EquipmentDetailModal } from "@/features/asset/components/EquipmentDetailModal"

interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  description: string
  status: 'active' | 'inactive'
  purchaseDate: string
}

export default function EquipmentPage() {
  const [search, setSearch] = useState("")
  const [configMachine, setConfigMachine] = useState<Equipment | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Equipment | null>(null)
  const [deletingItem, setDeletingItem] = useState<Equipment | null>(null)

  // Feature hooks
  const { data: rawAssets = [], isLoading: isLoadingAssets } = useAssets()
  const { data: rawGroupNodes = [] } = useGroupNodes()
  const createAsset = useCreateAsset()
  const updateAsset = useUpdateAsset()
  const deleteAsset = useDeleteAsset()

  // Map GroupNodes to local format
  const productionAreas = useMemo(() => 
    rawGroupNodes.map((n: any) => ({ id: n.id, name: n.name })),
  [rawGroupNodes])

  // Map Assets to local Equipment format
  const equipmentList = useMemo<Equipment[]>(() => {
    return rawAssets.map((item: any) => {
      const area = rawGroupNodes.find((a: any) => a.id === item.groupNodeId)
      return {
        id: item.id,
        code: item.code,
        name: item.name,
        areaId: item.groupNodeId || "",
        areaName: area?.name || "Chưa xác định",
        description: item.description || "",
        status: item.status?.toLowerCase() === 'active' ? 'active' : 'inactive',
        purchaseDate: item.purchaseDate,
      }
    })
  }, [rawAssets, rawGroupNodes])

  const filtered = equipmentList.filter(
    (e) =>
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.code.toLowerCase().includes(search.toLowerCase())
  )

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: Equipment, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDeleteClick = (item: Equipment, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    const payload: any = {
      code: data.code,
      name: data.name,
      groupNodeId: data.areaId,
      description: data.description || "",
      status: String(data.status).toUpperCase(),
      purchaseDate: data.purchaseDate || new Date().toISOString().split('T')[0],
    }

    if (editingItem) {
      updateAsset.mutate({ id: editingItem.id, dto: payload })
      // If the edited item is currently open in detail view, update it
      if (configMachine?.id === editingItem.id) {
        // Technically it should update via state/query, but this is a safeguard
      }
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
    <AppLayout>
      <div className="flex flex-col gap-4">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold font-mono text-foreground">Thiết bị</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Quản lý danh sách thiết bị và cấu hình kết nối IoT
            </p>
          </div>
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-[#00C2A8] text-[#0D1117] font-semibold hover:bg-[#00C2A8]/90 transition-colors"
          >
            <Plus size={14} />
            Thêm thiết bị
          </button>
        </div>

        {/* Search bar */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-card border border-border max-w-sm">
          <Search size={13} className="text-muted-foreground shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mã thiết bị..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>

        {/* Stats view */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="font-mono">
            <span className="text-foreground font-semibold">{equipmentList.length}</span> thiết bị
          </span>
          <span className="text-border">|</span>
          <span>
            <span className="text-[#10B981] font-semibold">
              {equipmentList.filter((e) => e.status === "active").length}
            </span>{" "}
            hoạt động
          </span>
          <span className="text-border">|</span>
          <span>
            <span className="text-muted-foreground font-semibold">
              {equipmentList.filter((e) => e.status === "inactive").length}
            </span>{" "}
            ngừng
          </span>
        </div>

        {/* Equipment list — grouped by area component */}
        <EquipmentTable 
          equipmentList={filtered} 
          onEdit={handleEdit} 
          onDelete={handleDeleteClick} 
          onOpenDetail={setConfigMachine} 
        />
      </div>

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
        onEdit={handleEdit} 
      />

      <DeleteDialog 
        open={deleteOpen} 
        onOpenChange={setDeleteOpen} 
        onConfirm={handleConfirmDelete} 
        title="Xóa thiết bị"
        description={`Bạn có chắc muốn xóa thiết bị "${deletingItem?.name}"?`}
      />
    </AppLayout>
  )
}
