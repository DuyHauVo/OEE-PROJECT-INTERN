"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Search, RotateCcw, Clock, AlertTriangle, Wrench, Zap } from "lucide-react"

// Mock data for stoppage report
const stoppageData = [
  { id: "1", date: "2025-02-26", equipment: "VF4-Phay 01", reason: "Hỏng hóc thiết bị", type: "Dừng", duration: "02:30:00", startTime: "08:15", endTime: "10:45", operator: "Nguyễn Văn A" },
  { id: "2", date: "2025-02-26", equipment: "VF4-Phay 02", reason: "Thiếu NVL", type: "Dừng", duration: "01:15:00", startTime: "14:00", endTime: "15:15", operator: "Trần Văn B" },
  { id: "3", date: "2025-02-25", equipment: "Tiện CNC 01", reason: "Bảo trì định kỳ", type: "Dừng", duration: "04:00:00", startTime: "06:00", endTime: "10:00", operator: "Lê Văn C" },
  { id: "4", date: "2025-02-25", equipment: "VF4-Phay 03", reason: "Sự cố điện", type: "Lỗi", duration: "00:45:00", startTime: "11:30", endTime: "12:15", operator: "Phạm Văn D" },
  { id: "5", date: "2025-02-24", equipment: "Mài 01", reason: "Nghỉ giữa giờ", type: "Dừng", duration: "00:30:00", startTime: "09:30", endTime: "10:00", operator: "Hoàng Văn E" },
]

const summaryStats = [
  { label: "Tổng thời gian dừng", value: "48:30:00", icon: Clock, color: "text-status-stopped", bgColor: "bg-status-stopped/10", borderColor: "border-status-stopped/30" },
  { label: "Số lần ngừng máy", value: "32", icon: AlertTriangle, color: "text-oee-poor", bgColor: "bg-oee-poor/10", borderColor: "border-oee-poor/30" },
  { label: "Dừng do bảo trì", value: "12", icon: Wrench, color: "text-primary", bgColor: "bg-primary/10", borderColor: "border-primary/30" },
  { label: "Dừng do sự cố", value: "20", icon: Zap, color: "text-status-idle", bgColor: "bg-status-idle/10", borderColor: "border-status-idle/30" },
]

export default function MachineStoppagePage() {
  const [fromDate, setFromDate] = useState("2025-02-01")
  const [toDate, setToDate] = useState("2025-02-26")
  const [selectedEquipment, setSelectedEquipment] = useState("all")
  const [selectedReason, setSelectedReason] = useState("all")

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Từ ngày</label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Đến ngày</label>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Thiết bị</label>
                <Select value={selectedEquipment} onValueChange={setSelectedEquipment}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Tất cả thiết bị" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả thiết bị</SelectItem>
                    <SelectItem value="VF4-Phay 01">VF4-Phay 01</SelectItem>
                    <SelectItem value="VF4-Phay 02">VF4-Phay 02</SelectItem>
                    <SelectItem value="Tiện CNC 01">Tiện CNC 01</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase">Nguyên nhân</label>
                <Select value={selectedReason} onValueChange={setSelectedReason}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Tất cả nguyên nhân" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả nguyên nhân</SelectItem>
                    <SelectItem value="NN001">Hỏng hóc thiết bị</SelectItem>
                    <SelectItem value="NN002">Thiếu NVL</SelectItem>
                    <SelectItem value="NN003">Nghỉ giữa giờ</SelectItem>
                    <SelectItem value="NN004">Bảo trì định kỳ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="bg-primary">
                <Search className="h-4 w-4 mr-2" />
                Lọc
              </Button>
              <Button variant="outline">
                <RotateCcw className="h-4 w-4 mr-2" />
                Đặt lại
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryStats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={index} className={`${stat.bgColor} ${stat.borderColor} border`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                    <Icon className={`h-8 w-8 ${stat.color} opacity-80`} />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Data Table */}
        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Chi tiết ngừng máy</h3>
              <p className="text-sm text-muted-foreground">{stoppageData.length} bản ghi</p>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>NGÀY</TableHead>
                  <TableHead>THIẾT BỊ</TableHead>
                  <TableHead>NGUYÊN NHÂN</TableHead>
                  <TableHead>LOẠI</TableHead>
                  <TableHead>BẮT ĐẦU</TableHead>
                  <TableHead>KẾT THÚC</TableHead>
                  <TableHead>THỜI GIAN DỪNG</TableHead>
                  <TableHead>NGƯỜI VẬN HÀNH</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stoppageData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.date}</TableCell>
                    <TableCell className="font-medium">{item.equipment}</TableCell>
                    <TableCell>{item.reason}</TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={item.type === "Lỗi" 
                          ? "bg-status-stopped/10 text-status-stopped border-status-stopped/30" 
                          : "bg-oee-poor/10 text-oee-poor border-oee-poor/30"
                        }
                      >
                        {item.type === "Lỗi" ? "▲ Lỗi" : "● Dừng"}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.startTime}</TableCell>
                    <TableCell>{item.endTime}</TableCell>
                    <TableCell className="font-medium text-status-stopped">{item.duration}</TableCell>
                    <TableCell>{item.operator}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
