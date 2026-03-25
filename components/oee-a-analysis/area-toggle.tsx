"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AreaToggleProps {
  selectedArea: "P" | "T" | "H"
  onAreaChange: (area: "P" | "T" | "H") => void
}

export function AreaToggle({ selectedArea, onAreaChange }: AreaToggleProps) {
  return (
    <div className="flex gap-3">
      <Button
        onClick={() => onAreaChange("P")}
        className={cn(
          "px-6 py-2 rounded-lg font-semibold transition-all duration-300",
          selectedArea === "P"
            ? "bg-cyan-500 text-white shadow-md hover:bg-cyan-600"
            : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-150"
        )}
      >
        Phay
      </Button>
      <Button
        onClick={() => onAreaChange("T")}
        className={cn(
          "px-6 py-2 rounded-lg font-semibold transition-all duration-300",
          selectedArea === "T"
            ? "bg-cyan-500 text-white shadow-md hover:bg-cyan-600"
            : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-150"
        )}
      >
        Tiện
      </Button>
      <Button
        onClick={() => onAreaChange("H")}
        className={cn(
          "px-6 py-2 rounded-lg font-semibold transition-all duration-300",
          selectedArea === "H"
            ? "bg-cyan-500 text-white shadow-md hover:bg-cyan-600"
            : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-150"
        )}
      >
        Hàn
      </Button>
    </div>
  )
}
