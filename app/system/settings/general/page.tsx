"use client"

import { useState, useEffect } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Spinner } from "@/components/ui/spinner"
import { 
  Settings, 
  Globe, 
  Server, 
  Key, 
  User, 
  Lock, 
  RefreshCw, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Wifi,
  Eye,
  EyeOff,
  Zap
} from "lucide-react"
import { cn } from "@/lib/utils"

type ConnectionMode = "tenant" | "customer"
type ConnectionStatus = "connected" | "disconnected" | "error" | "testing"

interface ThingsBoardConfig {
  mode: ConnectionMode
  serverUrl: string
  // Tenant mode
  tenantToken: string
  // Customer mode
  customerUsername: string
  customerPassword: string
  // Advanced
  reconnectInterval: number
  timeout: number
  autoReconnect: boolean
}

const initialConfig: ThingsBoardConfig = {
  mode: "tenant",
  serverUrl: "https://thingsboard.cloud",
  tenantToken: "",
  customerUsername: "",
  customerPassword: "",
  reconnectInterval: 30,
  timeout: 10,
  autoReconnect: true,
}

export default function SettingsGeneralPage() {
  const [config, setConfig] = useState<ThingsBoardConfig>(initialConfig)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected")
  const [lastTestTime, setLastTestTime] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showToken, setShowToken] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Load config from localStorage on mount
  useEffect(() => {
    const savedConfig = localStorage.getItem("thingsboard-config")
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig)
        setConfig(parsed)
        setConnectionStatus("connected")
        setLastTestTime(localStorage.getItem("thingsboard-last-test") || null)
      } catch {
        // Invalid JSON, use defaults
      }
    }
  }, [])

  const updateConfig = <K extends keyof ThingsBoardConfig>(key: K, value: ThingsBoardConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
  }

  const handleTestConnection = async () => {
    // Immediately set status to "testing"
    setIsTesting(true)
    setConnectionStatus("testing")
    
    // Simulate API call with random delay (2-4 seconds)
    const delay = 2000 + Math.random() * 2000
    await new Promise((resolve) => setTimeout(resolve, delay))
    
    // If Auto Reconnect is ON, always set to connected
    if (config.autoReconnect) {
      setConnectionStatus("connected")
    } else {
      // Fake logic: success if serverUrl is not empty and (token or username/password is provided)
      const isValid = config.serverUrl.trim() !== "" && 
        (config.mode === "tenant" 
          ? config.tenantToken.trim() !== "" 
          : config.customerUsername.trim() !== "" && config.customerPassword.trim() !== "")
      
      // Update status based on validation
      setConnectionStatus(isValid ? "connected" : "error")
    }
    
    // Update last test time
    const now = new Date()
    const timeString = `Hôm nay ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
    setLastTestTime(timeString)
    localStorage.setItem("thingsboard-last-test", timeString)
    
    // Re-enable button
    setIsTesting(false)
  }

  const handleSave = async () => {
    setIsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 1000))
    localStorage.setItem("thingsboard-config", JSON.stringify(config))
    setIsSaving(false)
  }

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case "connected":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
            ThingsBoard: Connected
          </Badge>
        )
      case "testing":
        return (
          <Badge className="bg-yellow-500/15 text-yellow-600 border-yellow-500/30 hover:bg-yellow-500/20 animate-pulse">
            <Spinner className="h-3.5 w-3.5 mr-1.5" />
            ThingsBoard: Testing...
          </Badge>
        )
      case "error":
        return (
          <Badge className="bg-red-500/15 text-red-600 border-red-500/30 hover:bg-red-500/20">
            <XCircle className="h-3.5 w-3.5 mr-1.5" />
            ThingsBoard: Error
          </Badge>
        )
      default:
        return (
          <Badge variant="secondary" className="border text-muted-foreground">
            <Wifi className="h-3.5 w-3.5 mr-1.5" />
            ThingsBoard: Disconnected
          </Badge>
        )
    }
  }

  return (
    <AppLayout>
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
                Cấu hình kết nối ThingsBoard cho hệ thống OEE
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
                  ThingsBoard Connection
                </CardTitle>
                <CardDescription>
                  Cấu hình kết nối tới ThingsBoard IoT Platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Connection Mode Selection */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Chọn Mode kết nối</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Tenant Option */}
                    <button
                      type="button"
                      onClick={() => updateConfig("mode", "tenant")}
                      className={cn(
                        "relative flex flex-col items-start gap-2 p-4 rounded-lg border-2 transition-all text-left",
                        config.mode === "tenant"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          config.mode === "tenant" ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          <Key className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <span className="font-semibold text-sm">Tenant</span>
                          {config.mode === "tenant" && (
                            <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Xác thực qua Tenant Admin Token - toàn quyền quản trị
                      </p>
                    </button>

                    {/* Customer Option */}
                    <button
                      type="button"
                      onClick={() => updateConfig("mode", "customer")}
                      className={cn(
                        "relative flex flex-col items-start gap-2 p-4 rounded-lg border-2 transition-all text-left",
                        config.mode === "customer"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          config.mode === "customer" ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          <User className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <span className="font-semibold text-sm">Customer</span>
                          {config.mode === "customer" && (
                            <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Xác thực qua Customer Username/Password - giới hạn phạm vi
                      </p>
                    </button>
                  </div>
                </div>

                {/* Server URL */}
                <div className="space-y-2">
                  <Label htmlFor="serverUrl" className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    Server URL
                  </Label>
                  <Input
                    id="serverUrl"
                    placeholder="https://thingsboard.cloud"
                    value={config.serverUrl}
                    onChange={(e) => updateConfig("serverUrl", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Ví dụ: https://thingsboard.cloud hoặc https://demo.thingsboard.io
                  </p>
                </div>

                {/* Auth Input - Dynamic based on mode */}
                {config.mode === "tenant" ? (
                  <div className="space-y-2">
                    <Label htmlFor="tenantToken" className="flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      Tenant Admin Access Token
                    </Label>
                    <div className="relative">
                      <Input
                        id="tenantToken"
                        type={showToken ? "text" : "password"}
                        placeholder="Nhập Access Token của Tenant Admin"
                        value={config.tenantToken}
                        onChange={(e) => updateConfig("tenantToken", e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken(!showToken)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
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
                )}

                {/* Advanced Settings */}
                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-medium text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    Advanced Settings
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reconnectInterval" className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 text-muted-foreground" />
                        Reconnect Interval (s)
                      </Label>
                      <Input
                        id="reconnectInterval"
                        type="number"
                        min={5}
                        max={300}
                        value={config.reconnectInterval}
                        onChange={(e) => updateConfig("reconnectInterval", parseInt(e.target.value) || 30)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timeout" className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        Timeout (s)
                      </Label>
                      <Input
                        id="timeout"
                        type="number"
                        min={5}
                        max={60}
                        value={config.timeout}
                        onChange={(e) => updateConfig("timeout", parseInt(e.target.value) || 10)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                    <div>
                      <p className="font-medium text-sm">Auto Reconnect</p>
                      <p className="text-xs text-muted-foreground">
                        Tự động kết nối lại khi mất kết nối
                      </p>
                    </div>
                    <Switch
                      checked={config.autoReconnect}
                      onCheckedChange={(v) => {
                        updateConfig("autoReconnect", v)
                      }}
                    />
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
                    disabled={isTesting}
                    className={cn(
                      "flex-1 sm:flex-none min-w-[160px]",
                      isTesting && "border-yellow-500/50 text-yellow-600"
                    )}
                  >
                    {isTesting ? (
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
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 sm:flex-none"
                  >
                    {isSaving ? (
                      <>
                        <Spinner className="h-4 w-4 mr-2" />
                        Đang lưu...
                      </>
                    ) : (
                      "Save Changes"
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
                    <span className="text-sm text-muted-foreground">Mode</span>
                    <Badge variant="secondary" className="capitalize">
                      {config.mode}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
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
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Auto Reconnect</span>
                    <span className="text-sm font-medium">
                      {config.autoReconnect ? `${config.reconnectInterval}s` : "Off"}
                    </span>
                  </div>
                </div>

                {/* Quick Tips */}
                <div className="p-3 rounded-lg bg-muted/50 border mt-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    Quick Tips
                  </h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>- Sử dụng Tenant mode cho quyền quản trị đầy đủ</li>
                    <li>- Sử dụng Customer mode để giới hạn quyền truy cập</li>
                    <li>- Luôn test connection trước khi lưu</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
