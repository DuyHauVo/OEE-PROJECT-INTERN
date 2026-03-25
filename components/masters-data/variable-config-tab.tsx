"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ChevronDown } from "lucide-react"
import { useState } from "react"

export function VariableConfigTab() {
  const [expandedRules, setExpandedRules] = useState(false)

  return (
    <div className="space-y-4">
      {/* Status Rules */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-foreground">
            QUY TẮC TRẠNG THÁI MÁY (Machine Status Rules)
          </h3>
          <button
            onClick={() => setExpandedRules(!expandedRules)}
            className="p-1 hover:bg-secondary rounded transition-colors"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                expandedRules ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {expandedRules && (
          <div className="grid grid-cols-2 gap-2">
            {[
              { status: "Running", icon: "▶", color: "bg-green-50 border-green-200" },
              { status: "Idle", icon: "⏸", color: "bg-amber-50 border-amber-200" },
              { status: "Error", icon: "✕", color: "bg-red-50 border-red-200" },
              { status: "Stopped", icon: "⏹", color: "bg-gray-50 border-gray-200" },
            ].map((rule) => (
              <Card
                key={rule.status}
                className={`p-2.5 border ${rule.color} cursor-pointer`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-2">
                    <span className="text-lg font-semibold">{rule.icon}</span>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Trạng thái</p>
                      <p className="text-xs font-semibold">{rule.status}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">= giá trị</p>
                    <p className="text-base font-bold">
                      {["Running", "Idle", "Error", "Stopped"].indexOf(
                        rule.status
                      )}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Quick view */}
        <Card className="p-2 bg-muted/30">
          <div className="flex flex-wrap gap-1.5 items-center text-xs">
            <span className="font-semibold text-muted-foreground">XEM TRƯỚC QUY TẮC:</span>
            <span className="font-medium">1 - Running</span>
            <span className="text-muted-foreground">•</span>
            <span className="font-medium">2 - Idle</span>
            <span className="text-muted-foreground">•</span>
            <span className="font-medium">3 - Error</span>
            <span className="text-muted-foreground">•</span>
            <span className="font-medium">0 - Stopped</span>
          </div>
        </Card>
      </div>

      {/* Output Mode */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">
          CHẾ ĐỘ ĐẾM SẢN LƯỢNG (Output Mode)
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2">
          Chọn cách thức để tính toán số lượng sản xuất và tồng trong OEE
        </p>

        <div className="grid grid-cols-2 gap-2">
          {[
            {
              label: "Tích luỹ (Accumulative)",
              desc: "Giá trị liên tục tăng lên từ thiết bị",
              selected: true,
            },
            {
              label: "Theo mẻ (Batch / Reset)",
              desc: "Mỗi sớm giờ để lấy giá trị và reset về 0",
              selected: false,
            },
          ].map((mode, idx) => (
            <Card
              key={idx}
              className={`p-2.5 cursor-pointer transition-all border ${
                mode.selected
                  ? "border-cyan-500 bg-cyan-50/30"
                  : "hover:border-gray-300"
              }`}
            >
              <p className="text-xs font-semibold text-foreground mb-1">
                {mode.label}
              </p>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {mode.desc}
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* Live Data Display */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">
          LIVE TB DATA (Real-time Values)
        </h3>
        <Card className="p-2.5 border-cyan-200 bg-cyan-50/30">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { name: "Machine Status", value: "1 (Running)" },
              { name: "Output Counter", value: "1,247" },
              { name: "Current Speed", value: "2,480" },
              { name: "Temperature", value: "64.2" },
            ].map((data) => (
              <div key={data.name} className="p-2 rounded bg-white/50 border border-gray-200">
                <p className="text-xs font-medium text-muted-foreground truncate">
                  {data.name}
                </p>
                <p className="text-base font-bold text-foreground">{data.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
