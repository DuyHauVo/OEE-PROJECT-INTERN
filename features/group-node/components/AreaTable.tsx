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
}: AreaTableProps) {
  const allSelected =
    areas.length > 0 && areas.every((a) => selectedIds.has(a.id))
  const someSelected = areas.some((a) => selectedIds.has(a.id))

  return (
    <div className="rounded-md border bg-card overflow-x-auto">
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
            <TableHead className="min-w-[120px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Mã khu vực sản xuất
            </TableHead>
            <TableHead className="min-w-[140px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Tên KVSX
            </TableHead>
            <TableHead className="min-w-[200px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Mô tả chi tiết
            </TableHead>
            <TableHead className="min-w-[140px] max-w-[200px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Tầng
            </TableHead>
            <TableHead className="min-w-[140px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">
              Khu vực cha
            </TableHead>
            <TableHead className="w-[100px] text-right font-semibold text-xs text-muted-foreground uppercase tracking-wider">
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
                  <TableCell className="font-mono text-sm font-semibold text-violet-600">
                    {area.code}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{area.name}</TableCell>
                  <TableCell className="max-w-[320px] text-sm text-muted-foreground line-clamp-2">
                    {area.description || '—'}
                  </TableCell>
                  <TableCell className="max-w-[200px]">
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
                    {(onEdit || onDelete) ? (
                      <div className="flex justify-end gap-1">
                        {onEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-violet-600"
                            onClick={() => onEdit(area)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {onDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-600"
                            onClick={() => onDelete(area)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
