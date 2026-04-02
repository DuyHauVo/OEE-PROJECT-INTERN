'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Search, Plus, FileDown, ChevronRight, Layers, LayoutGrid } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { DeleteDialog } from '@/components/oee/delete-dialog'
import {
  useGroupNodes,
  useCreateGroupNode,
  useUpdateGroupNode,
  useDeleteGroupNode,
} from '@/features/group-node/hooks/useGroupNodes'
import {
  useAreaLevelsQuery,
  useSeedAreaLevelsMutation,
} from '@/features/area-levels/hooks/useAreaLevels'
import type { ProductionAreaLevel } from '@/features/area-levels/api/area-levels.api'
import { levelVisualForOrder } from '@/features/area-levels/lib/level-visuals'
import { AreaTree } from '@/features/group-node/components/AreaTree'
import { AreaTable } from '@/features/group-node/components/AreaTable'
import { AreaFormModal } from '@/features/group-node/components/AreaFormModal'
import { AreaLevelSetup } from '@/features/group-node/components/AreaLevelSetup'
import * as XLSX from 'xlsx'
import { cn } from '@/lib/utils'
import { usePermissions } from '@/features/auth/hooks/usePermissions'

type AreaRow = {
  id: string
  code: string
  name: string
  description: string
  levelId: string
  parentId: string | null
  status: 'active' | 'inactive'
}

type LevelUi = {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  bgColor: string
  order: number
}

function buildLevelUiLevels(levels: ProductionAreaLevel[]): LevelUi[] {
  return [...levels]
    .sort((a, b) => a.order - b.order)
    .map((l) => {
      const p = levelVisualForOrder(l.order)
      const Icon = p.Icon
      return {
        id: l.id,
        name: l.name,
        order: l.order,
        icon: <Icon className={cn('h-3 w-3', p.iconClass)} />,
        color: p.iconClass,
        bgColor: p.dotClass,
      }
    })
}

function buildBreadcrumb(
  selectedId: string | null,
  areas: AreaRow[],
): { id: string | null; label: string }[] {
  const trail: { id: string | null; label: string }[] = [
    { id: null, label: 'Tất cả' },
  ]
  if (!selectedId) return trail
  const byId = new Map(areas.map((a) => [a.id, a]))
  const chain: { id: string; label: string }[] = []
  let cur: string | null = selectedId
  const guard = new Set<string>()
  while (cur && !guard.has(cur)) {
    guard.add(cur)
    const n = byId.get(cur)
    if (!n) break
    chain.unshift({ id: n.id, label: n.name })
    cur = n.parentId
  }
  return [...trail, ...chain]
}

export default function ProductionAreasPage() {
  const { data: rawGroupNodes = [] } = useGroupNodes()
  const { data: apiLevels = [], isSuccess: levelsLoaded } = useAreaLevelsQuery()
  const seedMut = useSeedAreaLevelsMutation()
  const createGroupNode = useCreateGroupNode()
  const updateGroupNode = useUpdateGroupNode()
  const deleteGroupNode = useDeleteGroupNode()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission('md-edit')
  const canDelete = hasPermission('md-delete')
  const canViewMd = hasPermission('md-view')

  const seedOnceRef = useRef(false)
  useEffect(() => {
    if (!levelsLoaded || seedOnceRef.current) return
    if (apiLevels.length === 0) {
      seedOnceRef.current = true
      seedMut.mutate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed once when empty
  }, [levelsLoaded, apiLevels.length])

  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [areaDialogOpen, setAreaDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingArea, setEditingArea] = useState<AreaRow | null>(null)
  const [deletingArea, setDeletingArea] = useState<AreaRow | null>(null)
  const [quickCreateFromLevelId, setQuickCreateFromLevelId] = useState<
    string | null
  >(null)

  const areas: AreaRow[] = useMemo(() => {
    return rawGroupNodes.map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      parentId: a.parentId ?? null,
      levelId: a.levelId ?? '',
      status: a.status === 'inactive' ? 'inactive' : 'active',
      description: a.description ?? '',
    }))
  }, [rawGroupNodes])

  const levelsById = useMemo(() => {
    const m = new Map<string, ProductionAreaLevel>()
    apiLevels.forEach((l) => m.set(l.id, l))
    return m
  }, [apiLevels])

  const uiLevels = useMemo(() => buildLevelUiLevels(apiLevels), [apiLevels])

  const getChildrenOfSelected = () => {
    if (!selectedNode) return areas.filter((a) => !a.parentId)
    return areas.filter((a) => a.parentId === selectedNode)
  }

  const filteredAreas = getChildrenOfSelected().filter(
    (a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.description || '').toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const parentName = (parentId: string | null) => {
    if (!parentId) return '—'
    return areas.find((p) => p.id === parentId)?.name ?? '—'
  }

  const breadcrumb = useMemo(
    () => buildBreadcrumb(selectedNode, areas),
    [selectedNode, areas],
  )

  const toggleRow = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleAllVisible = (checked: boolean) => {
    if (!checked) {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        filteredAreas.forEach((a) => next.delete(a.id))
        return next
      })
      return
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      filteredAreas.forEach((a) => next.add(a.id))
      return next
    })
  }

  const handleSaveArea = (data: Record<string, unknown>) => {
    const lid = (data.levelId as string | null | undefined) || undefined
    const dto = {
      code: data.code as string,
      name: data.name as string,
      parentId: (data.parentId as string | null) ?? null,
      description: (data.description as string) ?? '',
      ...(lid ? { levelId: lid } : {}),
      status: data.status as 'active' | 'inactive',
    }
    if (editingArea) {
      updateGroupNode.mutate({ id: editingArea.id, dto })
    } else {
      createGroupNode.mutate(dto)
    }
    setAreaDialogOpen(false)
    setQuickCreateFromLevelId(null)
  }

  const handleDelete = () => {
    if (!deletingArea) return
    const deletedId = deletingArea.id
    const parentId = deletingArea.parentId
    deleteGroupNode.mutate(deletedId, {
      onSuccess: () => {
        setDeleteDialogOpen(false)
        setDeletingArea(null)
        setSelectedIds((s) => {
          const n = new Set(s)
          n.delete(deletedId)
          return n
        })
        if (selectedNode === deletedId) {
          setSelectedNode(parentId ?? null)
        }
      },
    })
  }

  const handleExportExcel = () => {
    const dataToExport = areas.map((a) => {
      const lvl = a.levelId ? levelsById.get(a.levelId) : undefined
      return {
        'Mã Khu Vực': a.code,
        'Tên Khu Vực': a.name,
        'Mô tả': a.description,
        'Mã tầng': lvl ? `T${lvl.order}` : '',
        'Tên tầng': lvl?.name ?? '',
        'Khu vực cha': parentName(a.parentId),
        'Trạng Thái': a.status === 'active' ? 'Hoạt động' : 'Tạm dừng',
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(dataToExport)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Production Areas')
    XLSX.writeFile(
      workbook,
      `Khu_vuc_san_xuat_${new Date().toISOString().split('T')[0]}.xlsx`,
    )
  }

  return (
    <div className="flex h-[calc(100vh-100px)] flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Khu vực sản xuất
          </h1>
          <p className="text-sm text-muted-foreground">
            Quản lý sơ đồ tổ chức và phân cấp nhà máy
          </p>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-6 overflow-hidden flex-col lg:flex-row">
        {/* Desktop Sidebar (hidden on mobile) */}
        <div className="hidden lg:flex w-80 shrink-0 flex-col gap-3 overflow-hidden">
          <div className="flex max-h-[42vh] min-h-0 flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
            <AreaLevelSetup
              levels={apiLevels}
              areaCountByLevelId={(id) =>
                areas.filter((a) => a.levelId === id).length
              }
              onQuickAddArea={
                canEdit
                  ? (levelId) => {
                      setEditingArea(null)
                      setQuickCreateFromLevelId(levelId)
                      setAreaDialogOpen(true)
                    }
                  : undefined
              }
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
            <div className="border-b bg-muted/50 px-3 py-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Phân tầng
              </h3>
            </div>
            <AreaTree
              areas={areas}
              levels={uiLevels}
              selectedNode={selectedNode}
              setSelectedNode={setSelectedNode}
              onEdit={
                canEdit
                  ? (area) => {
                      setQuickCreateFromLevelId(null)
                      setEditingArea(area as AreaRow)
                      setAreaDialogOpen(true)
                    }
                  : undefined
              }
              onDelete={
                canDelete
                  ? (area) => {
                      setDeletingArea(area as AreaRow)
                      setDeleteDialogOpen(true)
                    }
                  : undefined
              }
            />
          </div>
        </div>
        
        {/* Mobile Accordion Sidebar (hidden on desktop) */}
        <div className="lg:hidden shrink-0 z-10 w-full">
          <Accordion type="single" collapsible defaultValue="area-tree" className="w-full space-y-2">
            <AccordionItem value="level-setup" className="border rounded-xl bg-card shadow-sm overflow-hidden px-1">
              <AccordionTrigger className="px-3 py-2 hover:no-underline [&[data-state=open]]:border-b">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-primary" />
                  <span>Thiết lập tầng</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-0">
                <div className="max-h-[45vh] overflow-y-auto pt-2">
                  <AreaLevelSetup
                    levels={apiLevels}
                    areaCountByLevelId={(id) =>
                      areas.filter((a) => a.levelId === id).length
                    }
                    onQuickAddArea={
                      canEdit
                        ? (levelId) => {
                            setEditingArea(null)
                            setQuickCreateFromLevelId(levelId)
                            setAreaDialogOpen(true)
                          }
                        : undefined
                    }
                  />
                </div>
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="area-tree" className="border rounded-xl bg-card shadow-sm overflow-hidden px-1">
              <AccordionTrigger className="px-3 py-2 hover:no-underline [&[data-state=open]]:border-b">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <LayoutGrid className="h-4 w-4 text-primary" />
                  <span>Bảng phân tầng</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-0">
                <div className="max-h-[45vh] overflow-y-auto pt-2">
                  <AreaTree
                    areas={areas}
                    levels={uiLevels}
                    selectedNode={selectedNode}
                    setSelectedNode={setSelectedNode}
                    onEdit={
                      canEdit
                        ? (area) => {
                            setQuickCreateFromLevelId(null)
                            setEditingArea(area as AreaRow)
                            setAreaDialogOpen(true)
                          }
                        : undefined
                    }
                    onDelete={
                      canDelete
                        ? (area) => {
                            setDeletingArea(area as AreaRow)
                            setDeleteDialogOpen(true)
                          }
                        : undefined
                    }
                  />
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div className="flex justify-center md:justify-start w-full md:w-auto overflow-hidden">
              <nav className="flex min-w-0 flex-wrap items-center justify-center md:justify-start gap-1 text-sm text-muted-foreground w-full">
                {breadcrumb.map((crumb, i) => (
                  <React.Fragment key={crumb.id ?? 'root'}>
                    {i > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedNode(crumb.id)}
                      className={cn(
                        'truncate rounded px-1.5 py-0.5 transition-colors hover:bg-muted hover:text-foreground',
                        (crumb.id === null
                          ? selectedNode === null
                          : selectedNode === crumb.id) &&
                          'font-medium text-primary',
                      )}
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                ))}
              </nav>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
              <div className="relative w-full sm:w-48 sm:min-w-[160px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm"
                  className="h-9 pl-9 w-full"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1 sm:flex-none whitespace-nowrap"
                  onClick={handleExportExcel}
                >
                  <FileDown className="mr-2 h-4 w-4" /> Xuất File
                </Button>
                <Button
                  size="sm"
                  className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground flex-1 sm:flex-none whitespace-nowrap"
                  onClick={() => {
                    setQuickCreateFromLevelId(null)
                    setEditingArea(null)
                    setAreaDialogOpen(true)
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" /> Thêm mới
                </Button>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            <AreaTable
              areas={filteredAreas}
              levelsById={levelsById}
              parentName={parentName}
              selectedIds={selectedIds}
              onNavigate={(id) => setSelectedNode(id)}
              onToggleRow={toggleRow}
              onToggleAllVisible={toggleAllVisible}
              onEdit={
                canEdit
                  ? (area) => {
                      setQuickCreateFromLevelId(null)
                      setEditingArea(area)
                      setAreaDialogOpen(true)
                    }
                  : undefined
              }
              onDelete={
                canDelete
                  ? (area) => {
                      setDeletingArea(area)
                      setDeleteDialogOpen(true)
                    }
                  : undefined
              }
            />
          </div>
        </div>
      </div>

      <AreaFormModal
        isOpen={areaDialogOpen}
        setOpen={(open) => {
          setAreaDialogOpen(open)
          if (!open) setQuickCreateFromLevelId(null)
        }}
        editingArea={editingArea}
        lockedParentId={
          editingArea ? null : quickCreateFromLevelId ? null : selectedNode
        }
        quickCreateLevelId={quickCreateFromLevelId}
        levels={uiLevels}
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
