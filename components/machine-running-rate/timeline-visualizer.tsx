"use client"

import React, { useState } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface TimelineSegment {
  status: "running" | "stop" | "idle" | "offline"
  startTime: number // in seconds from 00:00
  endTime: number // in seconds from 00:00
  duration: number // in seconds
}

interface TimelineVisualizerProps {
  segments: TimelineSegment[]
  displayMode?: "percentage" | "hours"
  className?: string
}

const STATUS_COLORS = {
  running: "bg-cyan-500",
  stop: "bg-red-500",
  idle: "bg-yellow-400",
  offline: "bg-gray-400",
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

const TOTAL_SECONDS_IN_DAY = 86400 // 24 hours

export function TimelineVisualizer({
  segments,
  displayMode = "percentage",
  className,
}: TimelineVisualizerProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  // Sort segments by start time
  const sortedSegments = [...segments].sort((a, b) => a.startTime - b.startTime)

  return (
    <TooltipProvider>
      <div className={cn("space-y-4", className)}>
        {/* Timeline Bars */}
        <div className="space-y-3">
          {/* Main Timeline Bar */}
          <div className="flex items-center gap-2 h-12">
            <span className="text-xs font-semibold text-slate-600 w-12">00:00</span>
            <div className="flex-1 relative h-8 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shadow-sm">
              {sortedSegments.map((segment, index) => {
                const widthPercentage = ((segment.endTime - segment.startTime) / TOTAL_SECONDS_IN_DAY) * 100
                const leftPercentage = (segment.startTime / TOTAL_SECONDS_IN_DAY) * 100

                return (
                  <Tooltip key={index}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "absolute h-full transition-all duration-300 cursor-pointer hover:opacity-80 active:opacity-70",
                          STATUS_COLORS[segment.status],
                          "border-l border-r border-slate-300/50",
                          hoveredIndex === index && "opacity-100 shadow-lg"
                        )}
                        style={{
                          left: `${leftPercentage}%`,
                          width: `${widthPercentage}%`,
                          minWidth: widthPercentage > 2 ? "auto" : "2px",
                        }}
                        onMouseEnter={() => setHoveredIndex(index)}
                        onMouseLeave={() => setHoveredIndex(null)}
                        data-segment={index}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-slate-900 text-white">
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold">{STATUS_LABELS[segment.status]}</p>
                        <p>
                          {formatTime(segment.startTime)} - {formatTime(segment.endTime)}
                        </p>
                        <p>Thời gian: {formatDuration(segment.duration)}</p>
                        <p>
                          Tỷ lệ:{" "}
                          {(
                            ((segment.endTime - segment.startTime) / TOTAL_SECONDS_IN_DAY) *
                            100
                          ).toFixed(1)}
                          %
                        </p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </div>
            <span className="text-xs font-semibold text-slate-600 w-12 text-right">24:00</span>
          </div>

          {/* Time Scale Markers */}
          <div className="flex items-center gap-2 h-6">
            <span className="w-12" />
            <div className="flex-1 relative h-full">
              {[0, 4, 8, 12, 16, 20, 24].map((hour) => {
                const leftPercentage = (hour / 24) * 100
                return (
                  <div
                    key={hour}
                    className="absolute top-0 flex flex-col items-center"
                    style={{ left: `${leftPercentage}%`, transform: "translateX(-50%)" }}
                  >
                    <div className="w-px h-2 bg-slate-300" />
                    <span className="text-xs text-slate-500 mt-1">
                      {String(hour).padStart(2, "0")}:00
                    </span>
                  </div>
                )
              })}
            </div>
            <span className="w-12" />
          </div>
        </div>

        {/* Statistics Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          {[
            { status: "running" as const, label: "Chạy" },
            { status: "stop" as const, label: "Dừng" },
            { status: "idle" as const, label: "Chờ" },
            { status: "offline" as const, label: "Offline" },
          ].map(({ status, label }) => {
            const totalTime = sortedSegments
              .filter((s) => s.status === status)
              .reduce((sum, s) => sum + (s.endTime - s.startTime), 0)
            const percentage = ((totalTime / TOTAL_SECONDS_IN_DAY) * 100).toFixed(1)

            return (
              <div
                key={status}
                className="p-2 bg-slate-50 rounded border border-slate-200 flex items-center gap-2"
              >
                <div className={cn("w-2 h-2 rounded-full", STATUS_COLORS[status])} />
                <div>
                  <div className="font-semibold text-slate-900">{percentage}%</div>
                  <div className="text-slate-600">{label}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </TooltipProvider>
  )
}
