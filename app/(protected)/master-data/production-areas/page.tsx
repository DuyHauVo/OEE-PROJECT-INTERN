'use client'

import React, { useState, useMemo } from 'react'
import {
  BarChart3,
  Settings,
  AlertTriangle,
  Package,
  AlertCircle,
  Clock,
  Calendar,
  LayoutGrid,
  Search,
  Plus,
  Trash2,
  FileDown,
  FileUp,
} from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { useGroupNodes, useCreateGroupNode, useUpdateGroupNode, useDeleteGroupNode } from "@/features/group-node/hooks/useGroupNodes"
import { AreaTree } from "@/features/group-node/components/AreaTree"
import { AreaTable } from "@/features/group-node/components/AreaTable"
import { AreaFormModal } from "@/features/group-node/components/AreaFormModal"
import * as XLSX from "xlsx"

const levels = [
  { id: "factory", name: "Nhà máy", icon: <LayoutGrid className="h-3 w-3" />, color: "text-blue-600", bgColor: "bg-blue-600", order: 1 },
  { id: "workshop", name: "Phân xưởng", icon: <LayoutGrid className="h-3 w-3" />, color: "text-indigo-600", bgColor: "bg-indigo-600", order: 2 },
  { id: "line", name: "Chuyền sản xuất", icon: <LayoutGrid className="h-3 w-3" />, color: "text-violet-600", bgColor: "bg-violet-600", order: 3 },
  { id: "area", name: "Khu vực máy", icon: <LayoutGrid className="h-3 w-3" />, color: "text-purple-600", bgColor: "bg-purple-600", order: 4 },
]

export default function ProductionAreasPage() {
  const { data: rawGroupNodes = [], isLoading } = useGroupNodes()
  const createGroupNode = useCreateGroupNode()
  const updateGroupNode = useUpdateGroupNode()
  const deleteGroupNode = useDeleteGroupNode()

  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [areaDialogOpen, setAreaDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingArea, setEditingArea] = useState<any>(null)
  const [deletingArea, setDeletingArea] = useState<any>(null)

  const getLevelFromId = (parentId: string | null): string => {
    if (!parentId) return "factory"
    const parent = rawGroupNodes.find((a: any) => a.id === parentId)
    if (!parent) return "factory"
    const parentLevelId = getLevelFromId(parent.parentId)
    const parentIdx = levels.findIndex(l => l.id === parentLevelId)
    return levels[parentIdx + 1]?.id || "area"
  }

  const areas = useMemo(() => {
    return rawGroupNodes.map((a: any) => ({
      ...a,
      levelId: a.levelId || getLevelFromId(a.parentId),
      status: a.status || "active",
      description: a.description || ""
    }))
  }, [rawGroupNodes])

  const getChildrenOfSelected = () => {
    if (!selectedNode) return areas.filter(a => !a.parentId)
    return areas.filter(a => a.parentId === selectedNode)
  }

  const filteredAreas = getChildrenOfSelected().filter(a =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const selectedTreeArea = selectedNode
    ? areas.find((a) => a.id === selectedNode)
    : undefined
  const selectedHasChildren = Boolean(
    selectedTreeArea && areas.some((a) => a.parentId === selectedTreeArea.id),
  )
  const canDeleteSelectedFromTree = Boolean(selectedTreeArea && !selectedHasChildren)

  const handleSaveArea = (data: any) => {
    if (editingArea) {
      updateGroupNode.mutate({ id: editingArea.id, dto: data })
    } else {
      createGroupNode.mutate(data)
    }
    setAreaDialogOpen(false)
  }

  const handleDelete = () => {
    if (!deletingArea) return
    const deletedId = deletingArea.id
    const parentId = deletingArea.parentId
    deleteGroupNode.mutate(deletedId, {
      onSuccess: () => {
        setDeleteDialogOpen(false)
        setDeletingArea(null)
        if (selectedNode === deletedId) {
          setSelectedNode(parentId ?? null)
        }
      },
    })
  }

  const handleExportExcel = () => {
    const dataToExport = areas.map(a => ({
      "Mã Khu Vực": a.code,
      "Tên Khu Vực": a.name,
      "Phân Cấp": levels.find(l => l.id === a.levelId)?.name,
      "Trực Thuộc": areas.find(p => p.id === a.parentId)?.name || "N/A",
      "Trạng Thái": a.status === 'active' ? 'Hoạt động' : 'Tạm dừng'
    }))

    const worksheet = XLSX.utils.json_to_sheet(dataToExport)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Production Areas")
    XLSX.writeFile(workbook, `Khu_vuc_san_xuat_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Khu vực sản xuất</h1>
          <p className="text-sm text-muted-foreground">Quản lý sơ đồ tổ chức và phân cấp nhà máy</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportExcel} className="h-9">
            <FileDown className="h-4 w-4 mr-2" /> Xuất Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            disabled={!canDeleteSelectedFromTree}
            title={
              !selectedTreeArea
                ? "Chọn một khu vực trên sơ đồ để xóa"
                : selectedHasChildren
                  ? "Chỉ xóa được khu vực không có khu vực con (leaf node)"
                  : `Xóa \"${selectedTreeArea.name}\"`
            }
            onClick={() => {
              if (!selectedTreeArea || selectedHasChildren) return
              setDeletingArea(selectedTreeArea)
              setDeleteDialogOpen(true)
            }}
          >
            <Trash2 className="h-4 w-4 mr-2" /> Xóa khu vực
          </Button>
          <Button size="sm" onClick={() => { setEditingArea(null); setAreaDialogOpen(true) }} className="bg-violet-600 hover:bg-violet-700 h-9">
            <Plus className="h-4 w-4 mr-2" /> Thêm khu vực
          </Button>
        </div>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Left Sidebar - Tree */}
        <div className="w-80 flex flex-col bg-card rounded-xl border border-border/60 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-muted/50">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-violet-600" /> Sơ đồ tổ chức
            </h3>
          </div>
          <AreaTree
            areas={areas}
            levels={levels}
            selectedNode={selectedNode}
            setSelectedNode={setSelectedNode}
            onRename={(id, newName) =>
              updateGroupNode.mutate({ id, dto: { name: newName } })
            }
          />
        </div>

        {/* Main Content - Table */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm khu vực..."
                className="pl-9 h-10 transition-all focus:ring-violet-500/20"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <AreaTable
            areas={filteredAreas}
            levels={levels}
            onEdit={(area) => { setEditingArea(area); setAreaDialogOpen(true) }}
            onDelete={(area) => { setDeletingArea(area); setDeleteDialogOpen(true) }}
          />
        </div>
      </div>

      <AreaFormModal
        isOpen={areaDialogOpen}
        setOpen={setAreaDialogOpen}
        editingArea={editingArea}
        lockedParentId={editingArea ? null : selectedNode}
        levels={levels}
        areas={areas}
        onSave={handleSaveArea}
      />

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Xóa khu vực sản xuất"
        description={`Bạn có chắc chắn muốn xóa khu vực "${deletingArea?.name}"? Hành động này không thể hoàn tác.`}
      />
    </div>
  )
}

