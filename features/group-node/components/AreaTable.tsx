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
                  <TableCell className="font-mono text-sm font-semibold text-primary whitespace-nowrap">
                    {area.code}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{area.name}</TableCell>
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
  )
}
