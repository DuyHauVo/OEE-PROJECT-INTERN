"use client"

import { Card } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

interface OutputModeToggleProps {
  currentMode: 'Accumulative' | 'Batch'
  onChange?: (mode: 'Accumulative' | 'Batch') => void
}

export function OutputModeToggle({
  currentMode,
  onChange,
}: OutputModeToggleProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-foreground">CHẾ ĐỘ ĐẾM SẢN LƯỢNG</h3>
      <p className="text-xs text-muted-foreground line-clamp-2">
        Chọn cách thức để lượng để tính toán số lượng sản xuất và tồng trong OEE
      </p>

      <RadioGroup value={currentMode} onValueChange={(value: any) => onChange?.(value)}>
        <div className="grid grid-cols-2 gap-2">
          {/* Accumulative */}
          <div className="relative">
            <RadioGroupItem
              value="Accumulative"
              id="accumulative"
              className="absolute top-2.5 left-2.5 z-10"
            />
            <Card
              className={`p-2.5 cursor-pointer transition-all ${
                currentMode === "Accumulative"
                  ? "border-cyan-500 bg-cyan-50/30"
                  : "hover:border-gray-300"
              }`}
              onClick={() => onChange?.("Accumulative")}
            >
              <label htmlFor="accumulative" className="flex flex-col gap-1 cursor-pointer pl-5">
                <p className="text-xs font-semibold text-foreground">Tích luỹ (Accumulative)</p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  Giá trị liên tục tăng lên để cấp có liên tục từ thiết bị. OEE tính luỹng giản từ hiệu chỉnh.
                </p>
              </label>
            </Card>
          </div>

          {/* Batch */}
          <div className="relative">
            <RadioGroupItem
              value="Batch"
              id="batch"
              className="absolute top-2.5 left-2.5 z-10"
            />
            <Card
              className={`p-2.5 cursor-pointer transition-all ${
                currentMode === "Batch"
                  ? "border-cyan-500 bg-cyan-50/30"
                  : "hover:border-gray-300"
              }`}
              onClick={() => onChange?.("Batch")}
            >
              <label htmlFor="batch" className="flex flex-col gap-1 cursor-pointer pl-5">
                <p className="text-xs font-semibold text-foreground">Theo mẻ (Batch / Reset)</p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  Mỗi sớm giờ để lấy giá trị được ghi nhận và sau đó được đặt lại về 0 / làm mới.
                </p>
              </label>
            </Card>
          </div>
        </div>
      </RadioGroup>
    </div>
  )
}
