'use client'

import React from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import type { ProductionAreaLevel } from '@/features/area-levels/api/area-levels.api'
import { levelTableBadgeClass } from '@/features/area-levels/lib/level-visuals'
import { cn } from '@/lib/utils'

interface AreaNode {
  id: string
  code: string
  name: string
  description: string
  levelId: string
  parentId: string | null
  status: 'active' | 'inactive'
}

interface AreaTableProps {
  areas: AreaNode[]
  levelsById: Map<string, ProductionAreaLevel>
  parentName: (parentId: string | null) => string
  selectedIds: Set<string>
  onToggleRow: (id: string, checked: boolean) => void
  onToggleAllVisible: (checked: boolean) => void
  onEdit?: (area: AreaNode) => void
  onDelete?: (area: AreaNode) => void
  onNavigate?: (id: string) => void
}

export function AreaTable({
  areas,
  levelsById,
  parentName,
  selectedIds,
  onToggleRow,
  onToggleAllVisible,
  onEdit,
  onDelete,
  onNavigate,
}: AreaTableProps) {
  const allSelected =
    areas.length > 0 && areas.every((a) => selectedIds.has(a.id))
  const someSelected = areas.some((a) => selectedIds.has(a.id))

  return (
    <div className="rounded-md border bg-card overflow-hidden">
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-[44px]">
              <Checkbox
                checked={
                  allSelected
                    ? true
                    : someSelected
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={(c) => onToggleAllVisible(c === true)}
                aria-label="Chọn tất cả"
              />
            </TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider whitespace-nowrap">
              Mã KVSX
            </TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider whitespace-nowrap">
              Tên KVSX
            </TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Mô tả
            </TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider whitespace-nowrap">
              Tầng
            </TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider whitespace-nowrap">
              KV cha
            </TableHead>
            <TableHead className="w-[88px] text-right font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Hành động
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {areas.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="h-24 text-center text-muted-foreground text-sm"
              >
                Không tìm thấy kết quả nào
              </TableCell>
            </TableRow>
          ) : (
            areas.map((area) => {
              const lvl = area.levelId ? levelsById.get(area.levelId) : undefined
              return (
                <TableRow
                  key={area.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(area.id)}
                      onCheckedChange={(c) =>
                        onToggleRow(area.id, c === true)
                      }
                      aria-label={`Chọn ${area.name}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div 
                      className="cursor-pointer group flex flex-col hover:opacity-80 transition-opacity"
                      onClick={() => onNavigate?.(area.id)}
                    >
                      <span className="font-mono text-sm font-semibold text-primary whitespace-nowrap group-hover:underline">
                        {area.code}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div 
                      className="font-medium text-sm cursor-pointer hover:opacity-80 hover:underline transition-opacity"
                      onClick={() => onNavigate?.(area.id)}
                    >
                      {area.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground line-clamp-2 max-w-[200px]">
                    {area.description || '—'}
                  </TableCell>
                  <TableCell className="max-w-[160px]">
                    {lvl ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          'inline-flex max-w-full overflow-hidden text-xs font-medium',
                          levelTableBadgeClass(lvl.order),
                        )}
                        title={lvl.name}
                      >
                        <span className="truncate">{lvl.name}</span>
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {parentName(area.parentId)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={() => onEdit?.(area)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-red-600"
                        onClick={() => onDelete?.(area)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden flex flex-col divide-y">
        <div className="p-3 bg-muted/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={
                allSelected ? true : someSelected ? 'indeterminate' : false
              }
              onCheckedChange={(c) => onToggleAllVisible(c === true)}
              aria-label="Chọn tất cả"
            />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Chọn tất cả
            </span>
          </div>
        </div>
        {areas.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            Không tìm thấy kết quả nào
          </div>
        ) : (
          areas.map((area) => {
            const lvl = area.levelId ? levelsById.get(area.levelId) : undefined
            return (
              <div key={area.id} className="p-4 flex flex-col gap-3 hover:bg-muted/30 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={selectedIds.has(area.id)}
                      onCheckedChange={(c) => onToggleRow(area.id, c === true)}
                      aria-label={`Chọn ${area.name}`}
                      className="mt-1"
                    />
                    <div 
                      className="cursor-pointer group"
                      onClick={() => onNavigate?.(area.id)}
                    >
                      <p className="font-mono text-sm font-semibold text-primary group-hover:underline">
                        {area.code}
                      </p>
                      <p className="font-medium text-sm text-foreground group-hover:underline">
                        {area.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => onEdit?.(area)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-red-600"
                      onClick={() => onDelete?.(area)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground line-clamp-2 pl-7">
                  {area.description || 'Chưa có mô tả'}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs mt-1 pl-7">
                  <div className="flex flex-col gap-1">
                    <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">Tầng</span>
                    <div>
                      {lvl ? (
                        <Badge
                          variant="outline"
                          className={cn(
                            'inline-flex max-w-full overflow-hidden text-xs font-medium',
                            levelTableBadgeClass(lvl.order),
                          )}
                        >
                          <span className="truncate">{lvl.name}</span>
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 text-right">
                    <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">KV Cha</span>
                    <span className="font-medium truncate">{parentName(area.parentId)}</span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
