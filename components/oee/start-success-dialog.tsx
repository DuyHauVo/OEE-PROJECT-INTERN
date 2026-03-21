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
import { PartyPopper, CheckCircle } from "lucide-react"

interface StartSuccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  jobId: string
  machineName: string
  onUpdateProduction: () => void
  loading?: boolean
}

export function StartSuccessDialog({
  open,
  onOpenChange,
  jobId,
  machineName,
  onUpdateProduction,
  loading = false,
}: StartSuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <DialogTitle className="text-center text-xl font-bold text-green-600">
            Bắt đầu thành công
          </DialogTitle>
          <DialogDescription className="text-center">
            Nhiệm vụ đã được kích hoạt và sẵn sàng cho sản xuất
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-6">
          <p className="text-center text-slate-600">
            Nhiệm vụ đã được kích hoạt
          </p>

          <div className="bg-slate-50 rounded-lg p-4 space-y-3 border border-slate-200">
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Mã Nhiệm Vụ
              </label>
              <p className="text-lg font-bold text-slate-900 mt-1">{jobId}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Tên Máy
              </label>
              <p className="text-base text-slate-900 mt-1">{machineName}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
          <Button
            onClick={onUpdateProduction}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 gap-2"
          >
            {loading ? "Đang chuyển hướng..." : "Cập nhật sản xuất"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
