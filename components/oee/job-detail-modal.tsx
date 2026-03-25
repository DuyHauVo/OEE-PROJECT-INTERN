"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"

interface JobDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: {
    id?: string
    jobId: string
    productCode: string
    process: string
    targetQty: number
    completedQty?: number
    status: "completed" | "in-progress" | "pending"
    equipmentName?: string
    equipment?: string
    startDate?: string
    endDate?: string
    duration?: string
  } | null
}

const getStatusBadgeStyles = (status: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-300"
    case "in-progress":
      return "bg-amber-100 text-amber-800 border-amber-300"
    case "pending":
      return "bg-red-100 text-red-800 border-red-300"
    default:
      return "bg-slate-100 text-slate-800 border-slate-300"
  }
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case "completed":
      return "Đã hoàn thành"
    case "in-progress":
      return "Đang thực hiện"
    case "pending":
      return "Chờ thực hiện"
    default:
      return status
  }
}

interface InfoItemProps {
  label: string
  value: React.ReactNode
}

function InfoItem({ label, value }: InfoItemProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
        {label}
      </p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  )
}

export function JobDetailModal({
  open,
  onOpenChange,
  task,
}: JobDetailModalProps) {
  if (!task) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Chi tiết Job</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* 2-Column Grid for Job Details */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">
              Thông tin công việc
            </h3>
            <div className="grid grid-cols-2 gap-6">
              {/* Left Column */}
              <div className="space-y-4">
                <InfoItem label="Mã nhiệm vụ (Job ID)" value={task.jobId} />
                <InfoItem
                  label="Thiết bị"
                  value={task.equipmentName || task.equipment || "—"}
                />
                <InfoItem label="Công đoạn" value={task.process} />
                <InfoItem label="Ngày bắt đầu" value={task.startDate || "—"} />
              </div>

              {/* Right Column */}
              <div className="space-y-4">
                <InfoItem
                  label="Trạng thái"
                  value={
                    <Badge className={getStatusBadgeStyles(task.status)}>
                      {getStatusLabel(task.status)}
                    </Badge>
                  }
                />
                <InfoItem label="Mã sản phẩm" value={task.productCode} />
                <InfoItem label="Thời lượng" value={task.duration || "—"} />
                <InfoItem label="Ngày kết thúc" value={task.endDate || "—"} />
              </div>
            </div>
          </div>

          {/* Output Information Card */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">
              Thông tin sản lượng
            </h3>
            <Card className="p-4 bg-slate-50 border-slate-200">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-3 rounded border border-slate-200">
                  <p className="text-xs text-muted-foreground font-semibold mb-2 uppercase tracking-wide">
                    Sản lượng mục tiêu (KH)
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {task.targetQty.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">sản phẩm</p>
                </div>
                <div className="bg-green-50 p-3 rounded border border-green-200">
                  <p className="text-xs text-green-700 font-semibold mb-2 uppercase tracking-wide">
                    Sản lượng hoàn thành (HT)
                  </p>
                  <p className="text-2xl font-bold text-green-700">
                    {(task.completedQty ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-green-600 mt-1">sản phẩm</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
