"use client"

import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts"
import { useState, useMemo } from "react"
import { mockMachineData } from "@/lib/mock-machine-data"
import { cn } from "@/lib/utils"

interface Top10ChartProps {
  area: "P" | "T" | "H"
  title: string
}

type MetricType = "running" | "idle" | "stop"

const METRIC_CONFIG = {
  running: {
    label: "Thời gian chạy",
    color: "#06b6d4",
    key: "runningTime",
  },
  idle: {
    label: "Thời gian chờ",
    color: "#facc15",
    key: "idleTime",
  },
  stop: {
    label: "Thời gian dừng",
    color: "#ef4444",
    key: "stopTime",
  },
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${minutes}m`
}

export function Top10Chart({ area, title }: Top10ChartProps) {
  const [selectedMetric, setSelectedMetric] = useState<MetricType>("running")

  const chartData = useMemo(() => {
    return mockMachineData
      .filter((m) => m.machineId.startsWith(area))
      .sort((a, b) => {
        const aValue = a[`${selectedMetric}Time` as keyof typeof a]
        const bValue = b[`${selectedMetric}Time` as keyof typeof b]
        return (bValue as number) - (aValue as number)
      })
      .slice(0, 10)
      .map((machine) => ({
        name: machine.machineId,
        value: (machine[`${selectedMetric}Time` as keyof typeof machine] as number) / 3600, // Convert to hours
        rawValue: machine[`${selectedMetric}Time` as keyof typeof machine] as number,
      }))
  }, [area, selectedMetric])

  const maxValue = chartData.length > 0 ? Math.max(...chartData.map((d) => d.value)) : 100

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      </div>

      {/* Metric Toggle */}
      <div className="flex gap-2">
        {(["running", "idle", "stop"] as const).map((metric) => (
          <Button
            key={metric}
            variant="outline"
            size="sm"
            onClick={() => setSelectedMetric(metric)}
            className={cn(
              "transition-all duration-300",
              selectedMetric === metric
                ? "bg-cyan-500 text-white border-cyan-500 hover:bg-cyan-600"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            )}
          >
            {METRIC_CONFIG[metric].label}
          </Button>
        ))}
      </div>

      {/* Chart */}
      <div className="w-full h-80 animate-in fade-in duration-500">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 80, left: 50, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" width={40} tick={{ fontSize: 12 }} />
            <Tooltip
              formatter={(value: number) => `${value.toFixed(1)}h`}
              labelFormatter={(label: string) => `${label}`}
              contentStyle={{
                backgroundColor: "#1e293b",
                border: "1px solid #64748b",
                borderRadius: "8px",
                color: "#ffffff",
              }}
            />
            <Bar
              dataKey="value"
              fill={METRIC_CONFIG[selectedMetric].color}
              radius={[0, 8, 8, 0]}
              isAnimationActive={true}
              animationDuration={500}
            >
              <LabelList
                dataKey="value"
                position="right"
                formatter={(value: number) => `${value.toFixed(1)}h`}
                fill="#64748b"
                fontSize={12}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
