"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface CurrentDataSourceProps {
  deviceId: string
  gatewayName: string
  status: 'Online' | 'Offline'
  lastSyncTime?: string
}

export function CurrentDataSource({
  deviceId,
  gatewayName,
  status,
  lastSyncTime,
}: CurrentDataSourceProps) {
  return (
    <Card className="p-3 border-cyan-200 bg-cyan-50/40">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Current Data Source</p>
          <p className="text-xs font-semibold text-foreground mt-0.5 truncate">
            {deviceId} ({gatewayName})
          </p>
        </div>
        <Badge
          className={`text-xs px-2 py-0.5 whitespace-nowrap ${
            status === "Online"
              ? "bg-green-600 hover:bg-green-700"
              : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {status}
        </Badge>
      </div>
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">
          Last synced: {lastSyncTime || "Never"}
        </p>
      </div>
    </Card>
  )
}
