'use client'

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { ProductionAssignment } from "@/lib/types"

interface TaskDetailModalProps {
  task: ProductionAssignment | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStartProduction: () => void | Promise<void>
  loading?: boolean
  actionLabel?: string
}

export function TaskDetailModal({
  task,
  open,
  onOpenChange,
  onStartProduction,
  loading = false,
  actionLabel = "Bắt đầu sản xuất",
}: TaskDetailModalProps) {
  if (!task) return null

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      pending: { label: "Chờ thực hiện", variant: "secondary" },
      "in-progress": { label: "Đang thực hiện", variant: "default" },
      completed: { label: "Hoàn thành", variant: "outline" },
      stopped: { label: "Dừng", variant: "destructive" },
    }
    return statusMap[status] || { label: status, variant: "secondary" }
  }

  const statusConfig = getStatusBadge(task.status)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[min(42rem,calc(100vw-1rem))] max-h-[min(90vh,100dvh)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chi tiết Nhiệm vụ</DialogTitle>
          <DialogDescription>
            Thông tin chi tiết về nhiệm vụ sản xuất được phân công
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Main Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Mã Nhiệm Vụ
                </label>
                <p className="text-lg font-bold text-slate-900 mt-1">{task.jobId}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Mã Thiết Bị
                </label>
                <p className="text-base text-slate-900 mt-1">{task.equipmentName}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Mã Sản Phẩm
                </label>
                <p className="text-base text-slate-900 mt-1">{task.productCode}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Công Đoạn
                </label>
                <p className="text-base text-slate-900 mt-1">{task.process}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Sản Lượng Mục Tiêu (KH)
                </label>
                <p className="text-base text-slate-900 mt-1">
                  {task.targetQuantity?.toLocaleString()} sp
                </p>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Trạng Thái
                </label>
                <div className="mt-1">
                  <Badge variant={statusConfig.variant}>
                    {statusConfig.label}
                  </Badge>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Ngày Bắt Đầu
                </label>
                <p className="text-base text-slate-900 mt-1">{task.startDate}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Ngày Kết Thúc
                </label>
                <p className="text-base text-slate-900 mt-1">{task.endDate}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Thời Gian Chuẩn
                </label>
                <p className="text-base text-slate-900 mt-1">{task.standardTime || "—"}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Ghi Chú
                </label>
                <p className="text-base text-slate-500 mt-1">{task.notes || "Không có"}</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            className="w-full min-h-11 sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
          <Button
            onClick={onStartProduction}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 w-full min-h-11 sm:w-auto touch-manipulation"
          >
            {loading ? "Đang xử lý..." : actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
