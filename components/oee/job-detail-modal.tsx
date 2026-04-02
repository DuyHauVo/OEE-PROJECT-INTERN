import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Trash2, Save, AlertCircle } from "lucide-react"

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
  onDelete?: (id: string) => void
  onSave?: (id: string, updates: any) => void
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

interface EditableInfoItemProps {
  label: string
  value: string | number
  onChange: (value: string) => void
  type?: string
  disabled?: boolean
  placeholder?: string
}

function EditableInfoItem({ label, value, onChange, type = "text", disabled, placeholder }: EditableInfoItemProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
        {label}
      </p>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 text-sm"
        disabled={disabled}
      />
    </div>
  )
}

export function JobDetailModal({
  open,
  onOpenChange,
  task,
  onDelete,
  onSave,
}: JobDetailModalProps) {
  const [editedData, setEditedData] = useState({
    productCode: "",
    process: "",
    targetQty: 0,
    startDate: "",
    endDate: "",
  })

  const formatDateTime = (val?: string) => {
    if (!val) return "";
    return val.substring(0, 10);
  }

  useEffect(() => {
    if (task) {
      setEditedData({
        productCode: task.productCode || "",
        process: task.process || "",
        targetQty: task.targetQty || 0,
        startDate: formatDateTime(task.startDate),
        endDate: formatDateTime(task.endDate),
      })
    }
  }, [task])

  const today = new Date().toISOString().split('T')[0];
  const finalStartDate = editedData.startDate;
  const finalEndDate = editedData.endDate;
  
  const isEndDateInvalid = finalEndDate < today && task?.status === "pending";

  const handleSave = () => {
    if (isEndDateInvalid) return;

    if (onSave && task?.id) {
      onSave(task.id, {
        productCode: editedData.productCode,
        process: editedData.process,
        targetQuantity: editedData.targetQty,
        startDate: finalStartDate,
        endDate: finalEndDate,
      })
    }
  }

  if (!task) return null

  const isReadOnly = task.status !== "pending"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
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
                <EditableInfoItem 
                  label="Công đoạn" 
                  value={editedData.process || ""} 
                  placeholder={task.process}
                  onChange={(val) => setEditedData(prev => ({ ...prev, process: val }))} 
                  disabled={isReadOnly}
                />
                <EditableInfoItem 
                  label="Ngày bắt đầu" 
                  type="date"
                  placeholder={formatDateTime(task.startDate)}
                  value={editedData.startDate} 
                  onChange={(val) => setEditedData(prev => ({ ...prev, startDate: val }))} 
                  disabled={isReadOnly}
                />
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
                <EditableInfoItem 
                  label="Mã sản phẩm" 
                  value={editedData.productCode || ""} 
                  placeholder={task.productCode}
                  onChange={(val) => setEditedData(prev => ({ ...prev, productCode: val }))} 
                  disabled={isReadOnly}
                />
                <InfoItem label="Thời lượng" value={task.duration || "—"} />
                <EditableInfoItem 
                  label="Ngày kết thúc" 
                  type="date"
                  placeholder={formatDateTime(task.endDate)}
                  value={editedData.endDate} 
                  onChange={(val) => setEditedData(prev => ({ ...prev, endDate: val }))} 
                  disabled={isReadOnly}
                />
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
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={editedData.targetQty || ""}
                      placeholder={task.targetQty.toString()}
                      onChange={(e) => setEditedData(prev => ({ ...prev, targetQty: Number(e.target.value) }))}
                      disabled={isReadOnly}
                      className="h-9 font-bold text-lg w-32"
                    />
                    <span className="text-xs text-muted-foreground mt-1">sản phẩm</span>
                  </div>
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

          {isEndDateInvalid && !isReadOnly && (
            <div className="bg-red-50 text-red-600 p-3 rounded flex items-center gap-2 text-sm mt-4">
              <AlertCircle className="h-4 w-4" />
              Ngày kết thúc không được trễ hơn ngày hiện tại (phải từ {new Date().toLocaleDateString('vi-VN')} trở đi)
            </div>
          )}

          <div className="flex justify-end border-t pt-4 gap-3">
            {onDelete && task.id && (
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirm("Bạn có chắc chắn muốn xóa nhiệm vụ này khỏi kế hoạch?")) {
                    onDelete(task.id!);
                  }
                }}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Xóa kế hoạch
              </Button>
            )}
            {onSave && !isReadOnly && (
              <Button disabled={isEndDateInvalid} onClick={handleSave} className="gap-2">
                <Save className="h-4 w-4" />
                Lưu kế hoạch
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
