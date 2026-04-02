"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TenantSettingsTable } from "@/features/system-settings/components/TenantSettingsTable"
import {
  Settings,
  Globe,
  Server,
  User,
  Lock,
  Clock,
  CheckCircle2,
  XCircle,
  Wifi,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useTestThingsboardConnection, useTenantSettingsQuery, useUpdateThingsboardConnection } from "@/features/system-settings/hooks/useSystemSettings"

type ConnectionStatus = "connected" | "disconnected" | "error" | "testing"

interface ThingsBoardConfig {
  serverUrl: string
  customerUsername: string
  customerPassword: string
}

const initialConfig: ThingsBoardConfig = {
  serverUrl: "",
  customerUsername: "",
  customerPassword: "",
}

export default function SettingsGeneralPage() {
  const [config, setConfig] = useState<ThingsBoardConfig>(initialConfig)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected")
  const [lastTestTime, setLastTestTime] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const testConnection = useTestThingsboardConnection()
  const updateConnection = useUpdateThingsboardConnection()
  const { data: tenantSetting, isLoading: isLoadingTenant } = useTenantSettingsQuery()

  const updateConfig = <K extends keyof ThingsBoardConfig>(key: K, value: ThingsBoardConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
  }

  const handleTestConnection = () => {
    setConnectionStatus('testing')

    testConnection.mutate(
      {
        thingsboardUrl: config.serverUrl,
        thingsboardUsername: config.customerUsername,
        thingsboardPassword: config.customerPassword,
      },
      {
        onSuccess: (result) => {
          setConnectionStatus(result.success ? 'connected' : 'error')

          const now = new Date()
          const timeString = `Hôm nay ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
          setLastTestTime(timeString)
        },
        onError: () => {
          setConnectionStatus('error')
        },
      },
    )
  }

  const handleUpdateConnection = () => {
    updateConnection.mutate({
      thingsboardUrl: config.serverUrl,
      thingsboardUsername: config.customerUsername,
      thingsboardPassword: config.customerPassword,
    })
  }

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case "connected":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
            DataHub: Connected
          </Badge>
        )
      case "testing":
        return (
          <Badge className="bg-yellow-500/15 text-yellow-600 border-yellow-500/30 hover:bg-yellow-500/20 animate-pulse">
            <Spinner className="h-3.5 w-3.5 mr-1.5" />
            DataHub: Testing...
          </Badge>
        )
      case "error":
        return (
          <Badge className="bg-red-500/15 text-red-600 border-red-500/30 hover:bg-red-500/20">
            <XCircle className="h-3.5 w-3.5 mr-1.5" />
            DataHub: Error
          </Badge>
        )
      default:
        return (
          <Badge variant="secondary" className="border text-muted-foreground">
            <Wifi className="h-3.5 w-3.5 mr-1.5" />
            DataHub: Disconnected
          </Badge>
        )
    }
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-primary/10 text-primary">
              <Settings className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                Settings {">"} General
              </h1>
              <p className="text-sm text-muted-foreground">
                Cấu hình kết nối DataHub cho hệ thống OEE
              </p>
            </div>
          </div>
          {getStatusBadge()}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Configuration Card */}
          <div className="lg:col-span-2">
            <Card className="border">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Globe className="h-5 w-5 text-primary" />
                  DataHub Connection
                </CardTitle>
                <CardDescription>
                  Xác thực qua Customer Username/Password - giới hạn phạm vi
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Server URL */}
                <div className="space-y-2">
                  <Label htmlFor="serverUrl" className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    Server URL
                  </Label>
                  <Input
                    id="serverUrl"
                    placeholder="https://datahub.example.com"
                    value={config.serverUrl}
                    onChange={(e) => updateConfig("serverUrl", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Ví dụ: https://datahub.example.com
                  </p>
                </div>

                {/* Customer Auth */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerUsername" className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      Username
                    </Label>
                    <Input
                      id="customerUsername"
                      placeholder="Nhập username"
                      value={config.customerUsername}
                      onChange={(e) => updateConfig("customerUsername", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerPassword" className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-muted-foreground" />
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="customerPassword"
                        type={showPassword ? "text" : "password"}
                        placeholder="Nhập password"
                        value={config.customerPassword}
                        onChange={(e) => updateConfig("customerPassword", e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Last Connection Test */}
                {lastTestTime && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                    <Clock className="h-4 w-4" />
                    <span>Last connection test: {lastTestTime}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={testConnection.isPending}
                    className={cn(
                      "flex-1 sm:flex-none min-w-[160px]",
                      testConnection.isPending && "border-yellow-500/50 text-yellow-600"
                    )}
                  >
                    {testConnection.isPending ? (
                      <>
                        <Spinner className="h-4 w-4 mr-2" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Wifi className="h-4 w-4 mr-2" />
                        Test Connection
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleUpdateConnection}
                    disabled={updateConnection.isPending || !config.serverUrl || !config.customerUsername}
                    className="flex-1 sm:flex-none min-w-[120px]"
                  >
                    {updateConnection.isPending ? (
                      <>
                        <Spinner className="h-4 w-4 mr-2" />
                        Updating...
                      </>
                    ) : (
                      "Update"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Connection Info Card */}
          <div className="lg:col-span-1">
            <Card className="border sticky top-6">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Server className="h-5 w-5 text-primary" />
                  Connection Info
                </CardTitle>
                <CardDescription>
                  Thông tin kết nối hiện tại
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Server URL</span>
                    <span className="text-sm font-medium truncate max-w-[150px]" title={config.serverUrl}>
                      {config.serverUrl || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Username</span>
                    <span className="text-sm font-medium truncate max-w-[150px]">
                      {config.customerUsername || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <div className="flex items-center gap-1.5">
                      {connectionStatus === "testing" ? (
                        <Spinner className="h-3 w-3 text-yellow-500" />
                      ) : (
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          connectionStatus === "connected" && "bg-emerald-500",
                          connectionStatus === "error" && "bg-red-500",
                          connectionStatus === "disconnected" && "bg-gray-400"
                        )} />
                      )}
                      <span className={cn(
                        "text-sm font-medium capitalize",
                        connectionStatus === "connected" && "text-emerald-600",
                        connectionStatus === "testing" && "text-yellow-600",
                        connectionStatus === "error" && "text-red-600",
                        connectionStatus === "disconnected" && "text-muted-foreground"
                      )}>
                        {connectionStatus === "testing" ? "Testing..." : connectionStatus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Tips */}
                <div className="p-3 rounded-lg bg-muted/50 border mt-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    Quick Tips
                  </h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>- Sử dụng Customer Username/Password để xác thực</li>
                    <li>- Quyền truy cập giới hạn theo phạm vi Customer</li>
                    <li>- Nhập thông tin và nhấn Test Connection để kiểm tra</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Available DataHubs */}
        <TenantSettingsTable
          onRowSelect={(setting) => {
            setConfig({
              serverUrl: setting.thingsboardUrl || "",
              customerUsername: setting.thingsboardUsername || "",
              customerPassword: setting.thingsboardPasswordEncrypted || "",
            })
          }}
        />
      </div>
    </>
  )
}

