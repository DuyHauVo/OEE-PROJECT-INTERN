'use client'

import React from 'react'
import { Pencil, Trash2, LayoutGrid } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface Level {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  bgColor: string
  order: number
}

interface AreaNode {
  id: string
  code: string
  name: string
  description: string
  levelId: string
  parentId: string | null
  status: "active" | "inactive"
}

interface AreaTableProps {
  areas: AreaNode[]
  levels: Level[]
  onEdit: (area: AreaNode) => void
  onDelete: (area: AreaNode) => void
}

export function AreaTable({ areas, levels, onEdit, onDelete }: AreaTableProps) {
  const getLevel = (id: string) => levels.find(l => l.id === id)

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-[120px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">Mã KVSX</TableHead>
            <TableHead className="font-semibold text-xs text-muted-foreground uppercase tracking-wider font-mono">Tên Khu Vực Sản Xuất</TableHead>
            <TableHead className="w-[150px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">Phân cấp</TableHead>
            <TableHead className="w-[120px] font-semibold text-xs text-muted-foreground uppercase tracking-wider">Trạng thái</TableHead>
            <TableHead className="w-[100px] text-right font-semibold text-xs text-muted-foreground uppercase tracking-wider">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {areas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center text-muted-foreground text-sm">
                Không tìm thấy kết quả nào
              </TableCell>
            </TableRow>
          ) : (
            areas.map((area) => (
              <TableRow key={area.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-mono text-sm font-semibold text-violet-600">{area.code}</TableCell>
                <TableCell className="font-medium text-sm">{area.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <span className={getLevel(area.levelId)?.color}>
                      {getLevel(area.levelId)?.icon}
                    </span>
                    <span className="text-sm">{getLevel(area.levelId)?.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant="outline" 
                    className={area.status === 'active' 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                      : "bg-slate-50 text-slate-600 border-slate-200"}
                  >
                    {area.status === 'active' ? 'Hoạt động' : 'Tạm dừng'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-violet-600"
                      onClick={() => onEdit(area)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-red-600"
                      onClick={() => onDelete(area)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
