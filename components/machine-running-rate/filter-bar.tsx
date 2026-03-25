"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RefreshCw, Settings } from "lucide-react"

interface FilterBarProps {
  selectedArea: string
  selectedDate: string
  displayMode: "percentage" | "hours"
  onAreaChange: (area: string) => void
  onDateChange: (date: string) => void
  onDisplayModeChange: (mode: "percentage" | "hours") => void
  onRefresh: () => void
}

export default function FilterBar({
  selectedArea,
  selectedDate,
  displayMode,
  onAreaChange,
  onDateChange,
  onDisplayModeChange,
  onRefresh,
}: FilterBarProps) {
  const today = new Date().toISOString().split("T")[0]
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0]

  const getDisplayLabel = () => {
    return displayMode === "percentage" ? "Hiển thị %" : "Hiển thị giờ"
  }

  return (
    <Card className="p-4 border-slate-200">
      <div className="flex items-end gap-4 flex-wrap">
        {/* Area Select */}
        <div className="flex-1 min-w-[200px]">
          <Label className="text-xs font-semibold text-slate-600 mb-2 block">
            KHU VỰC
          </Label>
          <Select value={selectedArea} onValueChange={onAreaChange}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toàn nhà máy</SelectItem>
              <SelectItem value="phay">Khu P (Phay)</SelectItem>
              <SelectItem value="tien">Khu T (Tiện)</SelectItem>
              <SelectItem value="mai">Khu M (Mài)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Quick Date Buttons */}
        <div className="flex gap-2">
          <Button
            variant={selectedDate === today ? "default" : "outline"}
            size="sm"
            className="h-9"
            onClick={() => onDateChange(today)}
          >
            Hôm nay
          </Button>
          <Button
            variant={selectedDate === yesterday ? "default" : "outline"}
            size="sm"
            className="h-9"
            onClick={() => onDateChange(yesterday)}
          >
            Hôm qua
          </Button>
        </div>

        {/* Date Picker */}
        <div>
          <Label className="text-xs font-semibold text-slate-600 mb-2 block">
            NGÀY
          </Label>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="h-9 text-sm w-[140px]"
          />
        </div>

        {/* Settings Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 w-9 p-0"
              title="Cài đặt hiển thị"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <div className="p-3 space-y-2 border-b">
              <div className="text-xs font-semibold text-slate-600">
                CHẾ ĐỘ HIỂN THỊ
              </div>
            </div>
            <DropdownMenuItem
              onClick={() => onDisplayModeChange("percentage")}
              className={`cursor-pointer ${
                displayMode === "percentage" ? "bg-blue-50" : ""
              }`}
            >
              <div className="flex items-center gap-2 w-full">
                <input
                  type="radio"
                  checked={displayMode === "percentage"}
                  readOnly
                  className="w-4 h-4"
                />
                <span className="text-sm">Hiển thị %</span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDisplayModeChange("hours")}
              className={`cursor-pointer ${
                displayMode === "hours" ? "bg-blue-50" : ""
              }`}
            >
              <div className="flex items-center gap-2 w-full">
                <input
                  type="radio"
                  checked={displayMode === "hours"}
                  readOnly
                  className="w-4 h-4"
                />
                <span className="text-sm">Hiển thị giờ</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Refresh Button */}
        <Button
          variant="outline"
          size="sm"
          className="h-9 px-4"
          onClick={onRefresh}
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  )
}
