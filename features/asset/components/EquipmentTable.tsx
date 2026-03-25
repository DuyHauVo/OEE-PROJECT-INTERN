'use client'

import React from 'react'
import { Pencil, Trash2, Cpu, Circle, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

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

interface EquipmentTableProps {
  equipmentList: Equipment[]
  onEdit: (item: Equipment, e: React.MouseEvent) => void
  onDelete: (item: Equipment, e: React.MouseEvent) => void
  onOpenDetail: (item: Equipment) => void
}

export function EquipmentTable({ equipmentList, onEdit, onDelete, onOpenDetail }: EquipmentTableProps) {
  // Group by area
  const areaMap: Record<string, { areaName: string; items: Equipment[] }> = {}
  equipmentList.forEach((eq) => {
    if (!areaMap[eq.areaId]) areaMap[eq.areaId] = { areaName: eq.areaName, items: [] }
    areaMap[eq.areaId].items.push(eq)
  })

  if (Object.entries(areaMap).length === 0) {
    return (
      <div className="flex items-center justify-center h-32 rounded-lg border border-border bg-card text-sm text-muted-foreground">
        Không tìm thấy thiết bị
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {Object.entries(areaMap).map(([areaId, { areaName, items }]) => (
        <div key={areaId}>
          {/* Area header */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {areaName}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-secondary text-muted-foreground">
              {items.length}
            </span>
            <div className="flex-1 h-px bg-border/60" />
          </div>

          {/* Equipment rows */}
          <div className="rounded-lg border border-border bg-card overflow-hidden divide-y divide-border">
            {items.map((eq) => (
              <div
                key={eq.id}
                onClick={() => onOpenDetail(eq)}
                className="group flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-secondary/50 transition-colors"
              >
                {/* Status dot */}
                <Circle
                  size={8}
                  className={cn(
                    "fill-current shrink-0",
                    eq.status === "active" ? "text-[#10B981]" : "text-[#6B7280]"
                  )}
                />

                {/* Code */}
                <span className="w-20 shrink-0 font-mono text-xs font-semibold text-[#00C2A8]">
                  {eq.code}
                </span>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{eq.name}</p>
                  {eq.description && (
                    <p className="text-[11px] text-muted-foreground truncate">{eq.description}</p>
                  )}
                </div>

                {/* Area badge */}
                <span className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded bg-secondary text-[10px] text-muted-foreground shrink-0">
                  <Cpu size={10} />
                  {eq.areaName}
                </span>

                {/* Status label */}
                <span
                  className={cn(
                    "hidden md:block px-2 py-0.5 rounded text-[10px] font-medium shrink-0",
                    eq.status === "active"
                      ? "bg-[#10B981]/10 text-[#10B981]"
                      : "bg-[#6B7280]/10 text-[#6B7280]"
                  )}
                >
                  {eq.status === "active" ? "Hoạt động" : "Ngừng"}
                </span>

                {/* Row actions — visible on hover */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={(e) => onEdit(eq, e)}
                    title="Chỉnh sửa"
                    className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={(e) => onDelete(eq, e)}
                    title="Xóa"
                    className="p-1.5 rounded text-muted-foreground hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                <ChevronRight
                  size={14}
                  className="text-muted-foreground/40 group-hover:text-muted-foreground shrink-0 transition-colors"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
