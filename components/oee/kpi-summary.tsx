"use client"

import { useMemo } from "react"
import { Card } from "@/components/ui/card"
import { CheckCircle2, Clock, AlertCircle, ListTodo } from "lucide-react"

interface ScheduleItem {
  id: string
  jobId: string
  productCode: string
  process: string
  targetQty: number
  completedQty?: number
  status: "completed" | "in-progress" | "pending"
}

interface Machine {
  id: string
  name: string
  code: string
  status: string
  schedule: Record<string, ScheduleItem[]>
}

interface KPISummaryProps {
  machines: Machine[]
}

interface KPIStats {
  total: number
  completed: number
  inProgress: number
  pending: number
}

export function KPISummary({ machines }: KPISummaryProps) {
  // Calculate statistics from all machines and their tasks
  const stats = useMemo<KPIStats>(() => {
    let total = 0
    let completed = 0
    let inProgress = 0
    let pending = 0

    machines.forEach((machine) => {
      Object.values(machine.schedule).forEach((tasksForDay) => {
        tasksForDay.forEach((task) => {
          total++
          switch (task.status) {
            case "completed":
              completed++
              break
            case "in-progress":
              inProgress++
              break
            case "pending":
              pending++
              break
          }
        })
      })
    })

    return { total, completed, inProgress, pending }
  }, [machines])

  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
  const inProgressRate = stats.total > 0 ? Math.round((stats.inProgress / stats.total) * 100) : 0
  const pendingRate = stats.total > 0 ? Math.round((stats.pending / stats.total) * 100) : 0

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 w-full">
      {/* Total Tasks Card */}
      <Card className="p-3 sm:p-4 bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-medium text-slate-600 mb-1">Tổng nhiệm vụ</p>
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-3xl font-bold text-slate-900">{stats.total}</span>
              <span className="hidden sm:inline text-xs text-slate-500">nhiệm vụ</span>
            </div>
          </div>
          <div className="flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-slate-200/50">
            <ListTodo className="w-4 h-4 sm:w-6 sm:h-6 text-slate-700" />
          </div>
        </div>
      </Card>

      {/* Completed Tasks Card */}
      <Card className="p-3 sm:p-4 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-medium text-green-700 mb-1">Đã hoàn thành</p>
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-3xl font-bold text-green-700">{stats.completed}</span>
              <span className="text-[10px] sm:text-xs text-green-600">({completionRate}%)</span>
            </div>
          </div>
          <div className="flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-green-200/50">
            <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" />
          </div>
        </div>
      </Card>

      {/* In Progress Tasks Card */}
      <Card className="p-3 sm:p-4 bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-medium text-amber-700 mb-1">Đang thực hiện</p>
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-3xl font-bold text-amber-700">{stats.inProgress}</span>
              <span className="text-[10px] sm:text-xs text-amber-600">({inProgressRate}%)</span>
            </div>
          </div>
          <div className="flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-amber-200/50">
            <Clock className="w-4 h-4 sm:w-6 sm:h-6 text-amber-600" />
          </div>
        </div>
      </Card>

      {/* Pending Tasks Card */}
      <Card className="p-3 sm:p-4 bg-gradient-to-br from-red-50 to-red-100 border-red-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-medium text-red-700 mb-1">Chờ thực hiện</p>
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-3xl font-bold text-red-700">{stats.pending}</span>
              <span className="text-[10px] sm:text-xs text-red-600">({pendingRate}%)</span>
            </div>
          </div>
          <div className="flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-red-200/50">
            <AlertCircle className="w-4 h-4 sm:w-6 sm:h-6 text-red-600" />
          </div>
        </div>
      </Card>
    </div>
  )
}
