"use client"

import React from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { MachineOperationalData } from "@/lib/mock-machine-data"

interface StatusStackChartProps {
  data: MachineOperationalData[]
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

export function StatusStackChart({ data }: StatusStackChartProps) {
  const chartData = data.map((dayData) => {
    const total =
      dayData.dailyStats.runningTime +
      dayData.dailyStats.stopTime +
      dayData.dailyStats.idleTime +
      dayData.dailyStats.offlineTime

    const runningPercent = total > 0 ? (dayData.dailyStats.runningTime / total) * 100 : 0
    const stopPercent = total > 0 ? (dayData.dailyStats.stopTime / total) * 100 : 0
    const idlePercent = total > 0 ? (dayData.dailyStats.idleTime / total) * 100 : 0
    const offlinePercent = total > 0 ? (dayData.dailyStats.offlineTime / total) * 100 : 0

    return {
      date: new Date(dayData.date).toLocaleDateString("vi-VN", {
        month: "2-digit",
        day: "2-digit",
      }),
      running: Math.round(runningPercent * 10) / 10,
      stop: Math.round(stopPercent * 10) / 10,
      idle: Math.round(idlePercent * 10) / 10,
      offline: Math.round(offlinePercent * 10) / 10,
    }
  })

  const CustomTooltip = (props: any) => {
    const { active, payload } = props
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-2 rounded-lg text-xs space-y-1 border border-slate-700">
          <p className="font-semibold">{payload[0].payload.date}</p>
          {payload.map((entry: any) => (
            <p key={entry.name} style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)}%
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="date"
          angle={-45}
          textAnchor="end"
          height={80}
          tick={{ fontSize: 12, fill: "#64748b" }}
        />
        <YAxis
          label={{ value: "Phần trăm (%)", angle: -90, position: "insideLeft" }}
          tick={{ fontSize: 12, fill: "#64748b" }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ paddingTop: "20px" }}
          iconType="square"
          formatter={(value) => STATUS_LABELS[value as keyof typeof STATUS_LABELS]}
        />
        <Bar dataKey="running" stackId="status" fill={STATUS_COLORS.running} />
        <Bar dataKey="stop" stackId="status" fill={STATUS_COLORS.stop} />
        <Bar dataKey="idle" stackId="status" fill={STATUS_COLORS.idle} />
        <Bar dataKey="offline" stackId="status" fill={STATUS_COLORS.offline} />
      </BarChart>
    </ResponsiveContainer>
  )
}
