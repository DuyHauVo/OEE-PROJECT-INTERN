'use client'

import { Card } from "@/components/ui/card"
import { AlertCircle, TrendingUp, TrendingDown } from "lucide-react"

interface OEEMetricsCardProps {
  label: string
  value: number
  unit?: string
  type?: 'oee' | 'availability' | 'performance' | 'quality'
  trend?: number
  target?: number
}

export function OEEMetricsCard({
  label,
  value,
  unit = "%",
  type = 'oee',
  trend,
  target,
}: OEEMetricsCardProps) {
  const getColor = () => {
    if (value >= (target || 85)) return "text-green-600"
    if (value >= (target ? target * 0.8 : 70)) return "text-amber-600"
    return "text-red-600"
  }

  const getBackgroundColor = () => {
    if (value >= (target || 85)) return "bg-green-50 border-green-200"
    if (value >= (target ? target * 0.8 : 70)) return "bg-amber-50 border-amber-200"
    return "bg-red-50 border-red-200"
  }

  const typeConfig: Record<string, { icon: any; color: string }> = {
    oee: { icon: '◆', color: 'text-blue-600' },
    availability: { icon: '✓', color: 'text-green-600' },
    performance: { icon: '→', color: 'text-amber-600' },
    quality: { icon: '★', color: 'text-purple-600' },
  }

  return (
    <Card className={`p-4 border-2 ${getBackgroundColor()}`}>
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <label className="text-xs font-semibold text-slate-600 uppercase">
            {label}
          </label>
          {trend !== undefined && (
            <div className="flex items-center gap-1">
              {trend > 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : trend < 0 ? (
                <TrendingDown className="h-4 w-4 text-red-600" />
              ) : null}
              <span className={`text-xs font-medium ${trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-2">
          <span className={`text-3xl font-bold ${getColor()}`}>
            {value.toFixed(1)}
          </span>
          <span className="text-sm text-slate-600">{unit}</span>
        </div>

        {target && (
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all ${getColor()}`}
                style={{ width: `${Math.min((value / target) * 100, 100)}%` }}
              />
            </div>
            <span className="text-xs text-slate-500">Mục tiêu: {target}%</span>
          </div>
        )}
      </div>
    </Card>
  )
}
