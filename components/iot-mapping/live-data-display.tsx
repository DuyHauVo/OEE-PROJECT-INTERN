"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { VariableMapping } from "@/lib/types"

interface LiveDataProps {
  variables: VariableMapping[]
  timestamp?: string
}

export function LiveDataDisplay({
  variables,
  timestamp,
}: LiveDataProps) {
  if (variables.length === 0) return null

  return (
    <Card className="p-2.5 border-cyan-200 bg-cyan-50/30">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-foreground">Live TB Data</h3>
        {timestamp && (
          <p className="text-xs text-muted-foreground">Updated: {timestamp}</p>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {variables.map((variable) => (
          <div key={variable.id} className="p-2 rounded bg-white/50 border border-gray-200">
            <p className="text-xs font-medium text-muted-foreground truncate">
              {variable.variableName}
            </p>
            <p className="text-base font-bold text-foreground">
              {variable.liveValue || "-"}
            </p>
            <p className="text-xs text-muted-foreground">{variable.unit}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}
