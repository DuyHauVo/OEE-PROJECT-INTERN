"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Signal } from "lucide-react"

interface Gateway {
  id: string
  name: string
  code?: string
  status: 'Online' | 'Offline'
}

interface GatewaySelectorProps {
  gateways: Gateway[]
  currentGatewayId?: string
  onChange?: (gatewayId: string) => void
}

export function GatewaySelector({
  gateways,
  currentGatewayId,
  onChange,
}: GatewaySelectorProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-foreground">SELECT DATA SOURCE GATEWAY</h3>
      <RadioGroup value={currentGatewayId || ""} onValueChange={onChange}>
        <div className="grid grid-cols-2 gap-2">
          {gateways.map((gateway) => (
            <div key={gateway.id} className="relative">
              <RadioGroupItem
                value={gateway.id}
                id={gateway.id}
                className="absolute top-2 left-2 z-10"
              />
              <Card
                className={`p-3 cursor-pointer transition-all ${
                  currentGatewayId === gateway.id
                    ? "border-cyan-500 bg-cyan-50/30"
                    : "hover:border-gray-300"
                }`}
                onClick={() => onChange?.(gateway.id)}
              >
                <label htmlFor={gateway.id} className="flex flex-col gap-2 cursor-pointer">
                  <div className="pl-5">
                    <p className="text-xs font-medium text-muted-foreground">
                      {gateway.code || gateway.name.split('-').slice(-1)[0]}
                    </p>
                    <p className="text-xs font-semibold text-foreground">{gateway.name}</p>
                  </div>
                  <div className="flex items-center gap-2 pl-5">
                    <Signal className="h-3 w-3" />
                    <Badge
                      variant="outline"
                      className={`text-xs px-1.5 py-0.5 ${
                        gateway.status === "Online"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      {gateway.status}
                    </Badge>
                  </div>
                </label>
              </Card>
            </div>
          ))}
        </div>
      </RadioGroup>
    </div>
  )
}
