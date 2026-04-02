'use client'

import React, { useMemo, useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { ProductionAreaLevel } from '@/features/area-levels/api/area-levels.api'
import {
  levelBadgeMutedBg,
  levelVisualForOrder,
} from '@/features/area-levels/lib/level-visuals'
import {
  useCreateAreaLevelMutation,
  useDeleteAreaLevelMutation,
  useUpdateAreaLevelMutation,
} from '@/features/area-levels/hooks/useAreaLevels'
import { cn } from '@/lib/utils'

const NEW_LEVEL_INPUT_ID = 'newLevelInput'

function nextLevelOrder(levels: ProductionAreaLevel[]) {
  if (levels.length === 0) return 1
  return Math.max(...levels.map((l) => l.order)) + 1
}

export type AreaLevelSetupProps = {
  levels: ProductionAreaLevel[]
  /** Số khu vực đang gán tầng này */
  areaCountByLevelId: (levelId: string) => number
  /** Mở form thêm khu vực với tầng đã chọn */
  onQuickAddArea?: (levelId: string) => void
  className?: string
}

export function AreaLevelSetup({
  levels,
  areaCountByLevelId,
  onQuickAddArea,
  className,
}: AreaLevelSetupProps) {
  const sorted = useMemo(
    () => [...levels].sort((a, b) => a.order - b.order),
    [levels],
  )
  const createMut = useCreateAreaLevelMutation()
  const updateMut = useUpdateAreaLevelMutation()
  const deleteMut = useDeleteAreaLevelMutation()

  const [deleteTarget, setDeleteTarget] = useState<ProductionAreaLevel | null>(
    null,
  )
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null)
  const [editingLevelName, setEditingLevelName] = useState('')
  const [newLevelName, setNewLevelName] = useState('')

  const nextOrder = nextLevelOrder(sorted)
  const addPreset = levelVisualForOrder(nextOrder)

  const focusNewLevelInput = () => {
    document.getElementById(NEW_LEVEL_INPUT_ID)?.focus()
  }

  const startEditLevel = (l: ProductionAreaLevel) => {
    setEditingLevelId(l.id)
    setEditingLevelName(l.name)
  }

  const cancelEditLevel = () => {
    setEditingLevelId(null)
    setEditingLevelName('')
  }

  const saveEditLevel = () => {
    if (!editingLevelId) return
    const trimmed = editingLevelName.trim()
    if (!trimmed) return
    const current = sorted.find((l) => l.id === editingLevelId)
    if (current && trimmed === current.name) {
      cancelEditLevel()
      return
    }
    updateMut.mutate(
      { id: editingLevelId, dto: { name: trimmed } },
      { onSuccess: () => cancelEditLevel() },
    )
  }

  const addLevel = () => {
    const trimmed = newLevelName.trim()
    if (!trimmed || createMut.isPending) return
    createMut.mutate(
      { name: trimmed, color: addPreset.colorKey },
      {
        onSuccess: () => {
          setNewLevelName('')
        },
      },
    )
  }

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      <div className="flex shrink-0 items-center justify-between border-b px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Thiết lập tầng
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground"
          onClick={focusNewLevelInput}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {sorted.map((l, index) => {
          const p = levelVisualForOrder(l.order)
          const RowIcon = p.Icon
          const count = areaCountByLevelId(l.id)
          return (
            <div
              key={l.id}
              className={cn(
                'group flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5',
                editingLevelId === l.id && 'ring-1 ring-violet-500',
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white',
                  p.dotClass,
                )}
              >
                {index + 1}
              </span>
              <span
                className={cn(
                  'flex shrink-0 items-center justify-center',
                  p.iconClass,
                )}
              >
                <RowIcon className="h-3 w-3" aria-hidden />
              </span>
              {editingLevelId === l.id ? (
                <>
                  <Input
                    value={editingLevelName}
                    onChange={(e) => setEditingLevelName(e.target.value)}
                    className="h-6 flex-1 text-xs"
                    disabled={updateMut.isPending}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditLevel()
                      if (e.key === 'Escape') cancelEditLevel()
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 shrink-0"
                    onClick={saveEditLevel}
                  >
                    <Check className="h-3 w-3 text-green-600" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 shrink-0"
                    onClick={cancelEditLevel}
                  >
                    <X className="h-3 w-3 text-red-600" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {l.name}
                  </span>
                  <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 transition-opacity lg:group-hover:opacity-100">
                    {onQuickAddArea && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 hover:bg-violet-100"
                        onClick={() => onQuickAddArea(l.id)}
                      >
                        <Plus className="h-3 w-3 text-violet-600" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 hover:bg-orange-100"
                      onClick={() => startEditLevel(l)}
                    >
                      <Pencil className="h-3 w-3 text-orange-500" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 hover:bg-red-100"
                      onClick={() => setDeleteTarget(l)}
                    >
                      <Trash2 className="h-3 w-3 text-red-500" />
                    </Button>
                  </div>
                  <Badge
                    variant="secondary"
                    className={cn(
                      'hidden lg:inline-flex h-4 shrink-0 px-1.5 py-0 text-[10px] font-medium lg:group-hover:hidden',
                      levelBadgeMutedBg(p.dotClass),
                      p.iconClass,
                    )}
                  >
                    {count}
                  </Badge>
                </>
              )}
            </div>
          )
        })}

        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-2 rounded-md border border-dashed border-muted-foreground/30 px-2 py-1.5 transition-colors hover:border-violet-400"
          onClick={focusNewLevelInput}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted">
            <Plus className="h-3 w-3 text-muted-foreground" />
          </span>
          <Input
            id={NEW_LEVEL_INPUT_ID}
            value={newLevelName}
            onChange={(e) => setNewLevelName(e.target.value)}
            placeholder="Thêm tầng mới..."
            className="h-6 flex-1 border-0 bg-transparent px-0 text-xs focus-visible:ring-0"
            disabled={createMut.isPending}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addLevel()
              }
            }}
          />
        </button>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa tầng?</AlertDialogTitle>
            <AlertDialogDescription>
              Xóa tầng &quot;{deleteTarget?.name}&quot;? Chỉ thực hiện được khi
              không có khu vực nào đang gán tầng này.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deleteMut.mutate(deleteTarget.id, {
                    onSettled: () => setDeleteTarget(null),
                  })
                }
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
