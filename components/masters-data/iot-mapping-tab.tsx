"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Zap, Signal, ChevronDown } from "lucide-react"

interface IoTMappingTabProps {
  machineId: string
  machineName: string
  linkedDevice: string
}

export function IoTMappingTab({
  machineId,
  machineName,
  linkedDevice,
}: IoTMappingTabProps) {
  const [selectedGateway, setSelectedGateway] = useState("GW-0041")
  const [expandedRules, setExpandedRules] = useState(false)
  const [selectedOutputMode, setSelectedOutputMode] = useState("Accumulative")

  const getGatewayInfo = (code: string) => {
    const gateways = [
      { name: "Gateway-LineA-01", code: "GW-0041", status: "Online", deviceId: "IoT-TB001" },
      { name: "Gateway-LineB-02", code: "GW-0042", status: "Online", deviceId: "IoT-TB002" },
      { name: "Gateway-LineC-03", code: "GW-0043", status: "Error", deviceId: "IoT-TB003" },
      { name: "Gateway-Backup-04", code: "GW-0044", status: "Online", deviceId: "IoT-TB004" },
    ]
    return gateways.find((gw) => gw.code === code)
  }

  const currentGateway = getGatewayInfo(selectedGateway)

  return (
    <div className="space-y-3 overflow-y-auto max-h-[70vh]">
      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION 1: Gateway Selection */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">SELECT DATA SOURCE GATEWAY</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            { name: "Gateway-LineA-01", code: "GW-0041", status: "Online" },
            { name: "Gateway-LineB-02", code: "GW-0042", status: "Online" },
            { name: "Gateway-LineC-03", code: "GW-0043", status: "Error" },
            { name: "Gateway-Backup-04", code: "GW-0044", status: "Online" },
          ].map((gw) => (
            <Card
              key={gw.code}
              className={`p-2.5 border cursor-pointer transition-all ${
                selectedGateway === gw.code
                  ? "border-cyan-500 bg-cyan-50/30"
                  : "hover:border-gray-300"
              }`}
              onClick={() => setSelectedGateway(gw.code)}
            >
              <div className="flex flex-col gap-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{gw.code}</p>
                  <p className="text-xs font-semibold text-foreground">{gw.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Signal className="h-3 w-3" />
                  <Badge
                    variant="outline"
                    className={`text-xs px-1.5 py-0.5 ${
                      gw.status === "Online"
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    {gw.status}
                  </Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION 2: Current Data Source */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {currentGateway && (
        <Card className="p-3 border-cyan-200 bg-cyan-50/40">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                Current Data Source
              </p>
              <p className="text-xs font-semibold text-foreground mt-0.5 truncate">
                {currentGateway.deviceId} ({currentGateway.code})
              </p>
            </div>
            <Badge className={`text-xs px-2 py-0.5 whitespace-nowrap ${
              currentGateway.status === "Online"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }`}>
              {currentGateway.status}
            </Badge>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Last synced: Today 14:31:05</p>
            <Button
              size="sm"
              className="bg-cyan-600 hover:bg-cyan-700 text-white gap-1 h-7 px-2 text-xs"
            >
              <Zap className="h-3 w-3" />
              Sync from TB
            </Button>
          </div>
        </Card>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION 3: OEE Variables Mapping */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">OEE VARIABLES</h3>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">OEE Variable</th>
                  <th className="px-3 py-2 text-left font-semibold">TB Telemetry Key</th>
                  <th className="px-3 py-2 text-left font-semibold">Data Type</th>
                  <th className="px-3 py-2 text-left font-semibold">Unit</th>
                  <th className="px-3 py-2 text-left font-semibold">Live Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[
                  {
                    name: "Machine Status",
                    key: "machine_state",
                    type: "Integer",
                    unit: "-",
                    value: "1 (Running)",
                  },
                  {
                    name: "Output Counter",
                    key: "output_count",
                    type: "Integer",
                    unit: "pcs",
                    value: "1,247",
                  },
                  {
                    name: "Current Speed",
                    key: "machine_speed",
                    type: "Float",
                    unit: "rpm",
                    value: "2,480",
                  },
                  {
                    name: "Temperature",
                    key: "spindle_temp",
                    type: "Float",
                    unit: "°C",
                    value: "64.2",
                  },
                ].map((row) => (
                  <tr key={row.key} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-medium">{row.name}</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">{row.key}</td>
                    <td className="px-3 py-2">
                      <Badge variant="secondary" className="text-xs px-1">
                        {row.type}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{row.unit}</td>
                    <td className="px-3 py-2 font-semibold">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION 4: Live TB Data */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-foreground">Live TB Data</h3>
          <p className="text-xs text-muted-foreground">Updated: Today 14:31:05</p>
        </div>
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

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION 5: Variable Configuration & Status Rules */}
      {/* ═══════════════════════════════════════════════════════════ */}
      
      {/* Status Rules */}
      <div className="space-y-2 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-foreground">
            DANH SÁCH BIẾN & QUY TẮC TRẠNG THÁI
          </h3>
          <button
            onClick={() => setExpandedRules(!expandedRules)}
            className="p-1 hover:bg-secondary rounded transition-colors"
          >
            <ChevronDown
              className={`h-3 w-3 transition-transform ${
                expandedRules ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {expandedRules && (
          <>
            {/* Status Rules Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { status: "Running", value: "1", color: "bg-green-50 border-green-200" },
                { status: "Idle", value: "2", color: "bg-amber-50 border-amber-200" },
                { status: "Error", value: "3", color: "bg-red-50 border-red-200" },
                { status: "Stopped", value: "0", color: "bg-gray-50 border-gray-200" },
              ].map((rule) => (
                <Card
                  key={rule.status}
                  className={`p-2.5 border ${rule.color} cursor-pointer`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Trạng thái</p>
                      <p className="text-xs font-semibold">{rule.status}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">= giá trị</p>
                      <p className="text-base font-bold">{rule.value}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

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
          </>
        )}
      </div>

      {/* Output Mode */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">
          CHẾ ĐỘ ĐẾM SẢN LƯỢNG
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2">
          Chọn cách thức để tính toán số lượng sản xuất và tồng trong OEE
        </p>

        <div className="grid grid-cols-2 gap-2">
          {[
            {
              id: "accumulative",
              label: "Tích luỹ (Accumulative)",
              desc: "Giá trị liên tục tăng lên từ thiết bị",
            },
            {
              id: "batch",
              label: "Theo mẻ (Batch / Reset)",
              desc: "Mỗi sớm giờ để lấy giá trị và reset về 0",
            },
          ].map((mode) => (
            <Card
              key={mode.id}
              className={`p-2.5 border cursor-pointer transition-all ${
                selectedOutputMode === mode.label
                  ? "border-cyan-500 bg-cyan-50/30"
                  : "hover:border-gray-300"
              }`}
              onClick={() => setSelectedOutputMode(mode.label)}
            >
              <p className="text-xs font-semibold text-foreground">{mode.label}</p>
              <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{mode.desc}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
