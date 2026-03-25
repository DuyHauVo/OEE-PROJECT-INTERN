"use client"

import { useState } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Card } from "@/components/ui/card"
import { Top10Chart } from "@/components/oee-a-analysis/top10-chart"
import { AreaToggle } from "@/components/oee-a-analysis/area-toggle"
import { MachineDataTable } from "@/components/oee-a-analysis/machine-data-table"
import { TrendingUp } from "lucide-react"

export default function OEEAAnalysisPage() {
  const [selectedArea, setSelectedArea] = useState<"P" | "T" | "H">("P")

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-8 h-8 text-cyan-500" />
            Phân Tích OEE/A
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            So sánh hiệu suất hoạt động của các máy giữa ba khu vực Phay, Tiện và Hàn
          </p>
        </div>

        {/* Three Top 10 Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Phay Chart */}
          <Card className="p-6 border-slate-200 animate-in fade-in slide-in-from-left-4">
            <Top10Chart area="P" title="Top 10 Run Time - Phay" />
          </Card>

          {/* Tiện Chart */}
          <Card className="p-6 border-slate-200 animate-in fade-in">
            <Top10Chart area="T" title="Top 10 Run Time - Tiện" />
          </Card>

          {/* Hàn Chart */}
          <Card className="p-6 border-slate-200 animate-in fade-in slide-in-from-right-4">
            <Top10Chart area="H" title="Top 10 Run Time - Hàn" />
          </Card>
        </div>

        {/* Area Selector */}
        <div className="flex items-center justify-center">
          <AreaToggle selectedArea={selectedArea} onAreaChange={setSelectedArea} />
        </div>

        {/* Machine Data Table */}
        <Card className="p-6 border-slate-200">
          <MachineDataTable
            area={selectedArea}
            title={`Dữ liệu máy - ${selectedArea === "P" ? "Phay" : selectedArea === "T" ? "Tiện" : "Hàn"}`}
          />
        </Card>
      </div>
    </AppLayout>
  )
}
