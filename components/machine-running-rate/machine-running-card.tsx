"use client"

import { Card } from "@/components/ui/card"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface MachineData {
  machineId: string
  runningTime: number
  stopTime: number
  idleTime: number
  offlineTime: number
}

interface MachineRunningCardProps {
  machine: MachineData
  displayMode: "percentage" | "hours"
  animationDelay?: number
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${minutes}m`
}

const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`
}

const StatusSegment = ({
  status,
  percentage,
  timeInSeconds,
  displayMode,
}: {
  status: string
  percentage: number
  timeInSeconds: number
  displayMode: "percentage" | "hours"
}) => {
  const statusConfig: {
    [key: string]: { color: string; label: string; bgColor: string }
  } = {
    running: {
      color: "bg-cyan-500",
      label: "Chạy",
      bgColor: "hover:bg-cyan-600",
    },
    stop: {
      color: "bg-red-500",
      label: "Dừng",
      bgColor: "hover:bg-red-600",
    },
    idle: {
      color: "bg-yellow-400",
      label: "Chờ",
      bgColor: "hover:bg-yellow-500",
    },
    offline: {
      color: "bg-gray-400",
      label: "Offline",
      bgColor: "hover:bg-gray-500",
    },
  }

  const config = statusConfig[status] || statusConfig.offline

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "h-12 rounded-md cursor-pointer transition-all duration-200 flex items-center justify-center text-white text-xs font-semibold",
              config.color,
              config.bgColor
            )}
            style={{ width: `${percentage}%`, minWidth: percentage > 5 ? "auto" : "2px" }}
          >
            {percentage > 8 && (
              <span>
                {displayMode === "percentage"
                  ? formatPercentage(percentage)
                  : formatTime(timeInSeconds)}
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent className="bg-slate-900 text-white border-slate-700">
          <div className="space-y-1">
            <p className="font-semibold">{config.label}</p>
            <p className="text-xs">
              {displayMode === "percentage"
                ? formatPercentage(percentage)
                : formatTime(timeInSeconds)}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default function MachineRunningCard({
  machine,
  displayMode,
  animationDelay = 0,
}: MachineRunningCardProps) {
  const total =
    machine.runningTime +
    machine.stopTime +
    machine.idleTime +
    machine.offlineTime

  const runningPercentage = (machine.runningTime / total) * 100
  const stopPercentage = (machine.stopTime / total) * 100
  const idlePercentage = (machine.idleTime / total) * 100
  const offlinePercentage = (machine.offlineTime / total) * 100

  const getStatus = () => {
    if (offlinePercentage > 50) return "offline"
    if (runningPercentage >= 70) return "excellent"
    if (runningPercentage >= 50) return "good"
    if (runningPercentage >= 30) return "fair"
    return "poor"
  }

  const statusBadges: {
    [key: string]: { label: string; color: string; variant: any }
  } = {
    excellent: {
      label: "Xuất sắc",
      color: "bg-green-50 text-green-700 border-green-200",
      variant: "outline",
    },
    good: {
      label: "Tốt",
      color: "bg-blue-50 text-blue-700 border-blue-200",
      variant: "outline",
    },
    fair: {
      label: "Bình thường",
      color: "bg-yellow-50 text-yellow-700 border-yellow-200",
      variant: "outline",
    },
    poor: {
      label: "Kém",
      color: "bg-red-50 text-red-700 border-red-200",
      variant: "outline",
    },
    offline: {
      label: "Offline",
      color: "bg-gray-50 text-gray-700 border-gray-200",
      variant: "outline",
    },
  }

  const statusBadge = statusBadges[getStatus()]

  return (
    <Card
      className="p-4 border-slate-200 hover:shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
      style={{
        animationDelay: `${animationDelay}ms`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{machine.machineId}</h3>
          <p className="text-xs text-slate-500">Tỷ lệ chạy máy - 24 giờ</p>
        </div>
        <Badge variant="outline" className={statusBadge.color}>
          {statusBadge.label}
        </Badge>
      </div>

      {/* Timeline Bar */}
      <div className="space-y-2 mb-4">
        <div className="flex gap-1 h-12 rounded-lg overflow-hidden bg-slate-100 p-1">
          {runningPercentage > 0 && (
            <StatusSegment
              status="running"
              percentage={runningPercentage}
              timeInSeconds={machine.runningTime}
              displayMode={displayMode}
            />
          )}
          {stopPercentage > 0 && (
            <StatusSegment
              status="stop"
              percentage={stopPercentage}
              timeInSeconds={machine.stopTime}
              displayMode={displayMode}
            />
          )}
          {idlePercentage > 0 && (
            <StatusSegment
              status="idle"
              percentage={idlePercentage}
              timeInSeconds={machine.idleTime}
              displayMode={displayMode}
            />
          )}
          {offlinePercentage > 0 && (
            <StatusSegment
              status="offline"
              percentage={offlinePercentage}
              timeInSeconds={machine.offlineTime}
              displayMode={displayMode}
            />
          )}
        </div>

        {/* Time Labels */}
        <div className="flex justify-between text-xs text-slate-500">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-600">Chạy</div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-cyan-600">
              {formatPercentage(runningPercentage)}
            </span>
            <span className="text-xs text-slate-500">
              {formatTime(machine.runningTime)}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-600">Dừng</div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-red-600">
              {formatPercentage(stopPercentage)}
            </span>
            <span className="text-xs text-slate-500">
              {formatTime(machine.stopTime)}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-600">Chờ</div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-yellow-600">
              {formatPercentage(idlePercentage)}
            </span>
            <span className="text-xs text-slate-500">
              {formatTime(machine.idleTime)}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-600">Offline</div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-gray-600">
              {formatPercentage(offlinePercentage)}
            </span>
            <span className="text-xs text-slate-500">
              {formatTime(machine.offlineTime)}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}
