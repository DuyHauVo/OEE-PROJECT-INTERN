"use client"

import { cn } from "@/lib/utils"
import { GripVertical, Pencil } from "lucide-react"

interface TaskCardProps {
  id: string
  jobId: string
  productCode: string
  process: string
  targetQty: number
  completedQty?: number
  status: "completed" | "in-progress" | "pending"
  isDragging?: boolean
  isDragOver?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragEnd?: (e: React.DragEvent) => void
  onClick?: () => void
  readOnly?: boolean
}

const getStatusStyles = (status: string) => {
  switch (status) {
    case "completed":
      return {
        container: "bg-green-50 border-l-4 border-green-500 hover:shadow-md",
        indicator: "text-green-600",
        badge: "bg-green-100 text-green-800",
      }
    case "in-progress":
      return {
        container: "bg-amber-50 border-l-4 border-amber-500 hover:shadow-md",
        indicator: "text-amber-600",
        badge: "bg-amber-100 text-amber-800",
      }
    case "pending":
      return {
        container: "bg-red-50 border-l-4 border-red-500 hover:shadow-md",
        indicator: "text-red-600",
        badge: "bg-red-100 text-red-800",
      }
    default:
      return {
        container: "bg-slate-50 border-l-4 border-slate-300",
        indicator: "text-slate-600",
        badge: "bg-slate-100 text-slate-800",
      }
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case "completed":
      return "✓"
    case "in-progress":
      return "⚙"
    case "pending":
      return "◆"
    default:
      return "○"
  }
}

export function TaskCard({
  id,
  jobId,
  productCode,
  process,
  targetQty,
  completedQty,
  status,
  isDragging,
  isDragOver,
  onDragStart,
  onDragEnd,
  onClick,
  readOnly = false,
}: TaskCardProps) {
  const styles = getStatusStyles(status)

  return (
    <div
      draggable={!readOnly}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className={cn(
        "p-3 rounded border-l-4 text-xs mb-2 group relative transition-all",
        readOnly ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
        styles.container,
        isDragging && "opacity-50 scale-95",
        isDragOver && "ring-2 ring-offset-2 ring-blue-400"
      )}
    >
      {/* Header with Job ID and Icons */}
      <div className="flex items-center gap-1 mb-2 justify-between">
        <div className="flex items-center gap-1">
          {!readOnly && (
            <GripVertical className="h-3 w-3 opacity-40 group-hover:opacity-100 transition-opacity cursor-grab" />
          )}
          <span className={styles.indicator}>{getStatusIcon(status)}</span>
          <span className="font-semibold text-slate-900">{jobId}</span>
        </div>
        {!readOnly && <Pencil className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />}
      </div>

      {/* Product Code and Process */}
      <div className="text-xs opacity-80 mb-2 text-slate-700">
        {productCode} - {process}
      </div>

      {/* Target and Completed Quantities */}
      <div className="flex items-center gap-2">
        <span className={cn("px-1.5 py-0.5 rounded text-xs font-medium", styles.badge)}>
          KH {targetQty.toLocaleString()}
        </span>
        {completedQty !== undefined && (
          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
            HT {completedQty.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  )
}
