"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"
import { useState } from "react"
import type { StatusRule } from "@/lib/types"

interface StatusRuleCardsProps {
  rules: StatusRule[]
  onViewRules?: () => void
}

const statusIcons: Record<string, string> = {
  'Running': '▶',
  'Idle': '⏸',
  'Error': '✕',
  'Dừng': '⏹',
}

const statusColors: Record<string, string> = {
  'Running': 'bg-green-50 text-green-700 border-green-200',
  'Idle': 'bg-yellow-50 text-yellow-700 border-yellow-200',
  'Error': 'bg-red-50 text-red-700 border-red-200',
  'Dừng': 'bg-gray-50 text-gray-700 border-gray-200',
}

export function StatusRuleCards({
  rules,
  onViewRules,
}: StatusRuleCardsProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-foreground">CHỈ ĐỊNH ĐẠI SỐ LƯỢNG VẤN ĐỀ</h3>
        <Button
          size="sm"
          variant="outline"
          className="gap-1 h-7 px-2"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </Button>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-2 gap-2">
          {rules.map((rule) => (
            <Card
              key={rule.value}
              className={`p-2.5 border ${statusColors[rule.status] || 'border-gray-200 bg-gray-50'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2 flex-1">
                  <span className="text-lg font-semibold leading-none">{statusIcons[rule.status] || '●'}</span>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Trạng thái</p>
                    <p className="text-xs font-semibold">{rule.status}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">= giá trị</p>
                  <p className="text-base font-bold text-foreground">{rule.value}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Quick View */}
      <Card className="p-2 bg-muted/30">
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs font-semibold text-muted-foreground">XEM TRUOC QUY TAC:</span>
          {rules.map((rule, idx) => (
            <div key={rule.value} className="flex items-center gap-1 text-xs">
              <span className="font-medium">{idx + 1}</span>
              <span className="text-muted-foreground">-</span>
              <span className="font-medium">{rule.status}</span>
              {idx < rules.length - 1 && <span className="text-muted-foreground">•</span>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
