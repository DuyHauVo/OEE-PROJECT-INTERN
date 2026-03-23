import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, CheckCircle2, Zap } from "lucide-react"
import { useRouter } from "next/navigation"
import { ProductionAssignment } from "@/lib/types"

interface TaskDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: ProductionAssignment | null
  mode: "confirm" | "view" | "success"
  onStart?: (task: ProductionAssignment) => void
  onUpdate?: () => void
}

export function TaskDetailDialog({
  open,
  onOpenChange,
  task,
  mode,
  onStart,
  onUpdate,
}: TaskDetailDialogProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  if (!task) return null

  const handleStartProduction = async () => {
    setIsLoading(true)
    try {
      if (onStart && task) {
        await onStart(task)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateProduction = () => {
    onOpenChange(false)
    if (onUpdate) {
      onUpdate()
    } else {
      router.push("/production/update")
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-status-idle/15 text-status-idle border-status-idle/30"
      case "in-progress":
        return "bg-status-maintenance/15 text-status-maintenance border-status-maintenance/30"
      case "completed":
        return "bg-status-running/15 text-status-running border-status-running/30"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending":
        return "Chờ thực hiện"
      case "in-progress":
        return "Đang thực hiện"
      case "completed":
        return "Hoàn thành"
      default:
        return status
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Chi tiết: {task.jobId}</DialogTitle>
        </DialogHeader>

        {/* Success State */}
        {mode === "success" && (
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <div className="text-6xl">
              🎉
            </div>
            <div className="text-center">
              <h3 className="text-2xl font-bold mb-2">Bắt đầu thành công!</h3>
              <p className="text-muted-foreground">Nhiệm vụ đã được kích hoạt</p>
            </div>
            <div className="bg-primary/10 px-6 py-3 rounded-lg border border-primary/30">
              <p className="text-sm font-mono text-primary">
                {task.jobId} · {task.equipmentName}
              </p>
            </div>
            <div className="flex gap-2 w-full">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Đóng
              </Button>
              <Button
                className="flex-1 bg-status-running text-status-running-foreground hover:bg-status-running/90"
                onClick={handleUpdateProduction}
              >
                <Zap className="h-4 w-4 mr-2" />
                Cập nhật sản xuất
              </Button>
            </div>
          </div>
        )}

        {/* Confirm State */}
        {mode === "confirm" && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-4">
                THÔNG TIN NHIỆM VỤ
              </h4>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ NHIỆM VỤ</p>
                  <p className="text-sm font-semibold text-primary">{task.jobId}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">TRẠNG THÁI</p>
                  <Badge className={getStatusColor("pending")}>
                    {getStatusLabel("pending")}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ THIẾT BỊ</p>
                  <p className="text-sm">{task.equipmentName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ SẢN PHẨM</p>
                  <p className="text-sm">{task.productCode}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">CÔNG ĐOẠN</p>
                  <p className="text-sm">{task.process}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">SẢN LƯỢNG</p>
                  <p className="text-sm font-semibold">{task.targetQuantity?.toLocaleString()} sp</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">NGÀY BẮT ĐẦU</p>
                  <p className="text-sm">{task.startDate}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">NGÀY KẾT THÚC</p>
                  <p className="text-sm">{task.endDate}</p>
                </div>
              </div>
            </div>

            <div className="bg-status-idle/10 border border-status-idle/30 rounded-lg p-4 flex gap-3">
              <AlertCircle className="h-5 w-5 text-status-idle flex-shrink-0 mt-0.5" />
              <p className="text-sm text-foreground">
                Sau khi bấm <span className="font-semibold">"Bắt đầu"</span>, nhiệm vụ chuyển sang <span className="font-semibold">Đang thực hiện</span>.
              </p>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Hủy
              </Button>
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={handleStartProduction}
                disabled={isLoading}
              >
                {isLoading && <Zap className="h-4 w-4 mr-2 animate-spin" />}
                Bắt đầu sản xuất
              </Button>
            </div>
          </div>
        )}

        {/* View State */}
        {mode === "view" && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-4">
                THÔNG TIN NHIỆM VỤ
              </h4>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ NHIỆM VỤ</p>
                  <p className="text-sm font-semibold text-primary">{task.jobId}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">TRẠNG THÁI</p>
                  <Badge className={getStatusColor("in-progress")}>
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    {getStatusLabel("in-progress")}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ THIẾT BỊ</p>
                  <p className="text-sm">{task.equipmentName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MÃ SẢN PHẨM</p>
                  <p className="text-sm">{task.productCode}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">CÔNG ĐOẠN</p>
                  <p className="text-sm">{task.process}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">SẢN LƯỢNG</p>
                  <p className="text-sm font-semibold">{task.targetQuantity?.toLocaleString()} sp</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">NGÀY BẮT ĐẦU</p>
                  <p className="text-sm">{task.startDate}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">NGÀY KẾT THÚC</p>
                  <p className="text-sm">{task.endDate}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Hủy
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
