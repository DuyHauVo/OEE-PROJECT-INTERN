"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

interface VirtualizedListItem {
  id: string
  jobId: string
  equipmentName: string
  productCode: string
  process: string
  targetQuantity: number
  actualQuantity: number
  ngQuantity: number
  availability: number
  performance: number
  quality: number
  oee: number
  status: "pending" | "in-progress" | "completed"
}

interface VirtualizedProductionListProps {
  items: VirtualizedListItem[]
  isLoading?: boolean
  onRowClick?: (item: VirtualizedListItem) => void
  itemHeight?: number
  containerHeight?: number
  overscan?: number
}

const ITEM_HEIGHT = 80
const CONTAINER_HEIGHT = 600
const OVERSCAN = 5

export function VirtualizedProductionList({
  items,
  isLoading = false,
  onRowClick,
  itemHeight = ITEM_HEIGHT,
  containerHeight = CONTAINER_HEIGHT,
  overscan = OVERSCAN,
}: VirtualizedProductionListProps) {
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const visibleRange = {
    start: Math.max(0, Math.floor(scrollTop / itemHeight) - overscan),
    end: Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan,
  }

  const visibleItems = items.slice(visibleRange.start, visibleRange.end)
  const offsetY = visibleRange.start * itemHeight

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget
      setScrollTop(target.scrollTop)
    },
    []
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-emerald-500/15 text-emerald-700"
      case "in-progress":
        return "bg-blue-500/15 text-blue-700"
      default:
        return "bg-slate-500/15 text-slate-700"
    }
  }

  const getOEEColor = (oee: number) => {
    if (oee >= 85) return "text-emerald-600"
    if (oee >= 70) return "text-blue-600"
    if (oee >= 50) return "text-amber-600"
    return "text-red-600"
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="relative w-full bg-white rounded-lg border overflow-hidden"
      style={{ height: containerHeight }}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-slate-50 border-b grid grid-cols-12 gap-4 px-4 py-3 text-sm font-semibold text-slate-700 h-14">
        <div className="col-span-1">STT</div>
        <div className="col-span-2">Mã Nhiệm Vụ</div>
        <div className="col-span-2">Thiết Bị</div>
        <div className="col-span-1">Mục Tiêu</div>
        <div className="col-span-1">Thực Tế</div>
        <div className="col-span-1">NG</div>
        <div className="col-span-1">OEE</div>
        <div className="col-span-1">Trạng Thái</div>
        <div className="col-span-1">Chất Lượng</div>
      </div>

      {/* Virtual List Container */}
      <div
        className="relative"
        style={{
          height: items.length * itemHeight,
        }}
      >
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {isLoading ? (
            <div className="space-y-2 px-4 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground text-sm">Không có dữ liệu</p>
            </div>
          ) : (
            visibleItems.map((item, index) => {
              const actualIndex = visibleRange.start + index
              return (
                <div
                  key={item.id}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    "grid grid-cols-12 gap-4 px-4 py-3 border-b text-sm transition-colors cursor-pointer hover:bg-slate-50",
                    item.status === "completed" && "bg-emerald-50/30"
                  )}
                  style={{ height: itemHeight }}
                >
                  {/* STT */}
                  <div className="col-span-1 flex items-center text-slate-600">
                    {actualIndex + 1}
                  </div>

                  {/* Job ID */}
                  <div className="col-span-2 flex items-center">
                    <span className="font-mono font-semibold text-primary hover:underline">
                      {item.jobId}
                    </span>
                  </div>

                  {/* Equipment */}
                  <div className="col-span-2 flex items-center text-slate-700">
                    {item.equipmentName}
                  </div>

                  {/* Target Quantity */}
                  <div className="col-span-1 flex items-center justify-center font-semibold text-slate-700">
                    {item.targetQuantity}
                  </div>

                  {/* Actual Quantity */}
                  <div className="col-span-1 flex items-center justify-center font-semibold text-slate-700">
                    {item.actualQuantity}
                  </div>

                  {/* NG Quantity */}
                  <div className="col-span-1 flex items-center justify-center font-semibold text-red-600">
                    {item.ngQuantity}
                  </div>

                  {/* OEE */}
                  <div className={cn("col-span-1 flex items-center justify-center font-bold text-lg", getOEEColor(item.oee))}>
                    {item.oee.toFixed(1)}%
                  </div>

                  {/* Status */}
                  <div className="col-span-1 flex items-center justify-center">
                    <Badge className={getStatusColor(item.status)}>
                      {item.status === "completed"
                        ? "Hoàn thành"
                        : item.status === "in-progress"
                        ? "Đang thực hiện"
                        : "Chờ thực hiện"}
                    </Badge>
                  </div>

                  {/* Quality */}
                  <div className="col-span-1 flex items-center justify-center font-semibold text-emerald-600">
                    {item.quality.toFixed(1)}%
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Empty State */}
      {!isLoading && items.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-muted-foreground text-sm">Không có dữ liệu để hiển thị</p>
        </div>
      )}

      {/* Scroll Indicator */}
      {items.length > 0 && (
        <div className="absolute right-1 top-14 bottom-0 w-1 bg-slate-200/50 rounded">
          <div
            className="bg-slate-400 rounded transition-all"
            style={{
              height: Math.max(20, (containerHeight / (items.length * itemHeight)) * containerHeight),
              top: (scrollTop / (items.length * itemHeight - containerHeight)) * (containerHeight - 40),
            }}
          />
        </div>
      )}
    </div>
  )
}
