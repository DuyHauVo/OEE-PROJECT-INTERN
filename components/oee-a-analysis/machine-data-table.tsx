"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { mockMachineData } from "@/lib/mock-machine-data"

interface MachineDataTableProps {
  area: "P" | "T" | "H"
  title: string
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${minutes}m`
}

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr)
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

export function MachineDataTable({ area, title }: MachineDataTableProps) {
  // Generate start and end dates (30 days range)
  const endDate = new Date("2026-03-17")
  const startDate = new Date(endDate)
  startDate.setDate(startDate.getDate() - 30)

  const machines = mockMachineData
    .filter((m) => m.machineId.startsWith(area))
    .sort((a, b) => {
      const aRunning =
        (a.runningTime / (a.runningTime + a.stopTime + a.idleTime + a.offlineTime)) * 100
      const bRunning =
        (b.runningTime / (b.runningTime + b.stopTime + b.idleTime + b.offlineTime)) * 100
      return bRunning - aRunning
    })

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>

      <div className="rounded-lg border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow className="border-b border-slate-200">
              <TableHead className="text-slate-700 font-semibold">Mã máy</TableHead>
              <TableHead className="text-slate-700 font-semibold">Ngày bắt đầu</TableHead>
              <TableHead className="text-slate-700 font-semibold">Ngày kết thúc</TableHead>
              <TableHead className="text-slate-700 font-semibold">Tổng thời gian chạy</TableHead>
              <TableHead className="text-slate-700 font-semibold">Tổng thời gian dừng</TableHead>
              <TableHead className="text-slate-700 font-semibold">Tổng thời gian nhàn rỗi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {machines.map((machine, index) => {
              const total =
                machine.runningTime + machine.stopTime + machine.idleTime + machine.offlineTime
              const idleTime = machine.idleTime

              return (
                <TableRow
                  key={machine.machineId}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  style={{
                    animation: `slideIn 0.3s ease-out ${index * 50}ms both`,
                  }}
                >
                  <TableCell className="font-semibold text-slate-900">
                    {machine.machineId}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {formatDate(startDate.toISOString().split("T")[0])}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {formatDate(endDate.toISOString().split("T")[0])}
                  </TableCell>
                  <TableCell>
                    <span className="bg-cyan-100 text-cyan-900 px-3 py-1 rounded-full text-sm font-medium">
                      {formatTime(machine.runningTime)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="bg-red-100 text-red-900 px-3 py-1 rounded-full text-sm font-medium">
                      {formatTime(machine.stopTime)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="bg-yellow-100 text-yellow-900 px-3 py-1 rounded-full text-sm font-medium">
                      {formatTime(idleTime)}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

