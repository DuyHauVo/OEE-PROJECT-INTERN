"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Zap } from "lucide-react"

interface CurrentDataSourceProps {
  deviceId: string
  gatewayName: string
  status: 'Online' | 'Offline'
  lastSyncTime?: string
  onSync?: () => void
}

export function CurrentDataSource({
  deviceId,
  gatewayName,
  status,
  lastSyncTime,
  onSync,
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
        <Button
          size="sm"
          className="bg-cyan-600 hover:bg-cyan-700 text-white gap-1 h-7 px-2 text-xs"
          onClick={onSync}
        >
          <Zap className="h-3 w-3" />
          Sync from TB
        </Button>
      </div>
    </Card>
  )
}
