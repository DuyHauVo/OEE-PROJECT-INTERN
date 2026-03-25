"use client"

import React, { useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface MultiDayTimelineProps {
  machineId: string
  days: number
  viewMode: "24h" | "shift"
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

export function MultiDayTimeline({
  machineId,
  days,
  viewMode,
}: MultiDayTimelineProps) {
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)

  const TOTAL_SECONDS_IN_DAY = 86400 // 24 hours
  const SHIFT_DURATION = 28800 // 8 hours (shift)

  const generateMockSegments = (date: Date) => {
    // Generate consistent segments for a date
    const dateStr = date.toISOString().split("T")[0]
    const seed = dateStr
      .split("")
      .reduce((sum, char) => sum + char.charCodeAt(0), 0)

    const segments: Array<{
      status: keyof typeof STATUS_COLORS
      startTime: number
      endTime: number
    }> = []
    let currentTime = 0
    const maxTime = viewMode === "24h" ? TOTAL_SECONDS_IN_DAY : SHIFT_DURATION

    while (currentTime < maxTime) {
      const rand = (seed + currentTime) % 100
      let status: keyof typeof STATUS_COLORS = "running"
      let duration = 1800

      if (rand < 70) {
        status = "running"
        duration = 1800 + ((seed + currentTime) % 3600)
      } else if (rand < 85) {
        status = "stop"
        duration = 600 + ((seed + currentTime) % 1200)
      } else if (rand < 95) {
        status = "idle"
        duration = 900 + ((seed + currentTime) % 1200)
      } else {
        status = "offline"
        duration = 1800 + ((seed + currentTime) % 1800)
      }

      const endTime = Math.min(currentTime + duration, maxTime)
      segments.push({
        status,
        startTime: currentTime,
        endTime,
      })

      currentTime = endTime
    }

    return segments
  }

  return (
    <TooltipProvider>
      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Timeline Header */}
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            {/* Date Labels */}
            <div className="flex gap-2">
              <div className="w-32 flex-shrink-0" />
              {Array.from({ length: days }).map((_, dayIndex) => {
                const date = new Date()
                date.setDate(date.getDate() - dayIndex)
                const dateStr = date.toLocaleDateString("vi-VN", {
                  weekday: "short",
                  month: "2-digit",
                  day: "2-digit",
                })

                return (
                  <div
                    key={dayIndex}
                    className="flex-1 min-w-max text-center text-xs font-semibold text-slate-600 pb-2 border-b-2 border-slate-200"
                  >
                    {dateStr}
                  </div>
                )
              })}
            </div>

            {/* Timeline Rows */}
            <div className="space-y-2 mt-4">
              {Array.from({ length: days }).map((_, dayIndex) => {
                const date = new Date()
                date.setDate(date.getDate() - dayIndex)
                const segments = generateMockSegments(date)

                return (
                  <div key={dayIndex} className="flex gap-2 items-start">
                    <div className="w-32 flex-shrink-0">
                      <div className="text-xs font-semibold text-slate-700">
                        {date.toLocaleDateString("vi-VN")}
                      </div>
                    </div>

                    {/* Timeline Bar */}
                    <div className="flex-1 min-w-max">
                      <div className="flex items-center h-10 bg-slate-100 rounded border border-slate-200 overflow-hidden">
                        {segments.map((segment, index) => {
                          const widthPercentage =
                            ((segment.endTime - segment.startTime) /
                              (viewMode === "24h"
                                ? TOTAL_SECONDS_IN_DAY
                                : SHIFT_DURATION)) *
                            100
                          const cellId = `${dayIndex}-${index}`

                          return (
                            <Tooltip key={index}>
                              <TooltipTrigger asChild>
                                <div
                                  className={cn(
                                    "h-full transition-all duration-200 cursor-pointer hover:opacity-80 border-r border-slate-300/30",
                                    STATUS_COLORS[segment.status],
                                    hoveredCell === cellId && "ring-2 ring-slate-900"
                                  )}
                                  style={{ width: `${widthPercentage}%` }}
                                  onMouseEnter={() => setHoveredCell(cellId)}
                                  onMouseLeave={() => setHoveredCell(null)}
                                />
                              </TooltipTrigger>
                              <TooltipContent
                                side="top"
                                className="bg-slate-900 text-white"
                              >
                                <div className="space-y-1 text-xs">
                                  <p className="font-semibold">
                                    {STATUS_LABELS[segment.status]}
                                  </p>
                                  <p>
                                    {formatTime(segment.startTime)} -{" "}
                                    {formatTime(segment.endTime)}
                                  </p>
                                  <p>
                                    Thời gian:{" "}
                                    {formatDuration(
                                      segment.endTime - segment.startTime
                                    )}
                                  </p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Time Scale */}
        <div className="flex gap-2">
          <div className="w-32 flex-shrink-0" />
          <div className="flex-1 min-w-max">
            <div className="flex justify-between text-xs text-slate-500 pl-2 pr-2">
              {viewMode === "24h"
                ? [0, 6, 12, 18, 24].map((hour) => (
                    <span key={hour}>{String(hour).padStart(2, "0")}:00</span>
                  ))
                : ["00:00", "02:40", "05:20", "08:00"].map((time) => (
                    <span key={time}>{time}</span>
                  ))}
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

export function ActivityStatistics({
  machineId,
  days,
}: {
  machineId: string
  days: number
}) {
  // Mock statistics
  const stats = [
    {
      label: "Tổng thời gian chạy",
      value: `${Math.floor(days * 19)}h`,
      color: "text-cyan-600",
    },
    {
      label: "Tổng thời gian dừng",
      value: `${Math.floor(days * 3)}h`,
      color: "text-red-600",
    },
    {
      label: "Tổng thời gian chờ",
      value: `${Math.floor(days * 1.5)}h`,
      color: "text-yellow-600",
    },
    {
      label: "Tỷ lệ chạy trung bình",
      value: `${(79 + Math.floor(Math.random() * 10))}%`,
      color: "text-green-600",
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
      {stats.map((stat) => (
        <Card key={stat.label} className="p-4 border-slate-200">
          <div className="text-xs font-semibold text-slate-600 mb-2">
            {stat.label}
          </div>
          <div className={cn("text-2xl font-bold", stat.color)}>{stat.value}</div>
        </Card>
      ))}
    </div>
  )
}
