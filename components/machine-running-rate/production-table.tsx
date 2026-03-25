"use client"

import React, { useState, useMemo } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { MachineOperationalData } from "@/lib/mock-machine-data"

interface ProductionTableProps {
  data: MachineOperationalData[]
}

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

const calculateRunningRatio = (runningTime: number, totalTime: number) => {
  if (totalTime === 0) return "0.0%"
  return `${((runningTime / totalTime) * 100).toFixed(1)}%`
}

export function ProductionTable({ data }: ProductionTableProps) {
  const [searchFilter, setSearchFilter] = useState<string>("")

  // Aggregate week statistics from daily data
  const weekStats = useMemo(() => {
    const totals = {
      runningTime: 0,
      stopTime: 0,
      idleTime: 0,
      offlineTime: 0,
      daysActive: data.length,
    }

    data.forEach((dayData) => {
      totals.runningTime += dayData.dailyStats.runningTime
      totals.stopTime += dayData.dailyStats.stopTime
      totals.idleTime += dayData.dailyStats.idleTime
      totals.offlineTime += dayData.dailyStats.offlineTime
    })

    return totals
  }, [data])

  // Create machine entries with running ratio
  const machines = useMemo(() => {
    const totalTime =
      weekStats.runningTime +
      weekStats.stopTime +
      weekStats.idleTime +
      weekStats.offlineTime

    // For single machine view, create one entry
    // This will be called per machine from the parent page
    return [
      {
        id: "week-summary",
        name: `Máy (${weekStats.daysActive} ngày)`,
        runningTime: weekStats.runningTime,
        stopTime: weekStats.stopTime,
        idleTime: weekStats.idleTime,
        totalTime: totalTime,
      },
    ]
  }, [weekStats])

  // Filter machines based on search
  const filteredMachines = useMemo(() => {
    return machines.filter((machine) =>
      machine.name.toLowerCase().includes(searchFilter.toLowerCase())
    )
  }, [machines, searchFilter])

  return (
    <div className="space-y-4">
      {/* Search Filter */}
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-2">
          Tìm Kiếm Máy
        </label>
        <Input
          placeholder="Nhập tên hoặc mã máy..."
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          className="w-full md:w-64"
        />
      </div>

      {/* Machines Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="w-12 text-center">STT</TableHead>
              <TableHead>Mã Máy</TableHead>
              <TableHead className="text-right">Thời gian chạy</TableHead>
              <TableHead className="text-right">Thời gian dừng</TableHead>
              <TableHead className="text-right">Thời gian chờ</TableHead>
              <TableHead className="text-right">Tỷ lệ chạy</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMachines.length > 0 ? (
              filteredMachines.map((machine, idx) => {
                const runningRatio = calculateRunningRatio(
                  machine.runningTime,
                  machine.totalTime
                )

                return (
                  <TableRow
                    key={machine.id}
                    className="animate-in fade-in"
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    <TableCell className="text-center text-sm font-medium text-slate-600">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="text-sm font-semibold text-slate-900">
                      {machine.name}
                    </TableCell>
                    <TableCell className="text-sm text-slate-700 text-right">
                      {formatDuration(machine.runningTime)}
                    </TableCell>
                    <TableCell className="text-sm text-slate-700 text-right">
                      {formatDuration(machine.stopTime)}
                    </TableCell>
                    <TableCell className="text-sm text-slate-700 text-right">
                      {formatDuration(machine.idleTime)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className="bg-cyan-100 text-cyan-800 border-cyan-300 font-semibold"
                      >
                        {runningRatio}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  Không có dữ liệu hoặc không tìm thấy máy phù hợp
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
