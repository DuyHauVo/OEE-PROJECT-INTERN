"use client"

import React, { useState } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { MachineOperationalData } from "@/lib/mock-machine-data"

interface TimelineChartProps {
  data: MachineOperationalData[]
  viewMode: "24h" | "shift"
  onDateSelect?: (date: string) => void
  onDateHover?: (date: string) => void
  selectedDate?: string
}

const STATUS_COLORS = {
  running: "#06b6d4", // cyan
  stop: "#ef4444", // red
  idle: "#facc15", // yellow
  offline: "#9ca3af", // gray
}

const STATUS_LABELS = {
  running: "Chạy",
  stop: "Dừng",
  idle: "Chờ",
  offline: "Offline",
}

const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

export function TimelineChart({ data, viewMode, onDateSelect, onDateHover, selectedDate }: TimelineChartProps) {
  const TOTAL_SECONDS = viewMode === "24h" ? 86400 : 28800 // 24h or 8h (shift)
  const TIMELINE_WIDTH = 800 // px width for timeline

  return (
    <div className="space-y-4">
      {/* Hour markers */}
      <div className="flex items-center gap-2">
        <div className="w-20 text-right pr-4 text-xs font-medium text-slate-600">Ngày</div>
        <div className="flex-1 relative" style={{ width: TIMELINE_WIDTH }}>
          <div className="flex justify-between px-0 text-xs font-semibold text-slate-700">
            {viewMode === "24h" ? (
              <>
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>24:00</span>
              </>
            ) : (
              <>
                <span>00:00</span>
                <span>02:00</span>
                <span>04:00</span>
                <span>06:00</span>
                <span>08:00</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Timeline bars for each day */}
      <div className="space-y-3">
        {data.map((dayData, index) => {
          const dateObj = new Date(dayData.date)
          const dateLabel = dateObj.toLocaleDateString("vi-VN", {
            weekday: "short",
            month: "2-digit",
            day: "2-digit",
          })

          const isSelected = selectedDate === dayData.date
          const isHighlighted = isSelected

          return (
            <div 
              key={`${dayData.date}-${index}`} 
              className="flex items-center gap-2 animate-in fade-in slide-in-from-left-4 cursor-pointer group" 
              style={{animationDelay: `${index * 50}ms`}}
              onClick={() => onDateSelect?.(dayData.date)}
              onMouseEnter={() => onDateHover?.(dayData.date)}
            >
              <div className="w-20 text-right pr-4 text-xs font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                {dateLabel}
              </div>
              
              <div
                className={cn(
                  "relative h-12 rounded-lg border overflow-hidden flex items-center transition-all duration-200",
                  isHighlighted 
                    ? "bg-cyan-50 border-cyan-300 shadow-md" 
                    : "bg-slate-100 border-slate-200 group-hover:border-slate-300"
                )}
                style={{ width: TIMELINE_WIDTH }}
              >
                {/* Timeline segments */}
                <div className="flex h-full w-full">
                  {dayData.segments.map((segment, segIdx) => {
                    const segmentWidth = ((segment.endTime - segment.startTime) / TOTAL_SECONDS) * 100
                    const duration = segment.endTime - segment.startTime
                    const startTimeLabel = formatTime(segment.startTime)
                    const endTimeLabel = formatTime(segment.endTime)
                    const durationLabel = formatDuration(duration)

                    return (
                      <TooltipProvider key={`${dayData.date}-${segIdx}`}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className="h-full cursor-pointer hover:opacity-80 transition-opacity duration-200"
                              style={{
                                width: `${segmentWidth}%`,
                                backgroundColor: STATUS_COLORS[segment.status],
                                minWidth: segmentWidth > 2 ? "auto" : "2px",
                              }}
                            />
                          </TooltipTrigger>
                          <TooltipContent className="bg-slate-900 text-white border-0">
                            <div className="space-y-1 text-xs">
                              <p className="font-semibold">
                                {STATUS_LABELS[segment.status]}
                              </p>
                              <p>
                                {startTimeLabel} → {endTimeLabel}
                              </p>
                              <p className="text-slate-300">{durationLabel}</p>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )
                  })}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
