"use client"

import { useState, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
  Radio,
  Plus,
  Search,
  ChevronDown,
  Key,
  Copy,
  Trash2,
  Check,
  RefreshCw,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
} from "lucide-react"
import { useIotDevices, useCreateIotDevice, useDeleteIotDevice, useIotDeviceCredentials } from "@/features/iot/hooks/useIotDevices"
import type { IotDevice } from "@/features/iot/api/iot.api"
import { toast } from "sonner"

type DeviceStatus = "Connected" | "Disconnected"

/** Map `connected` boolean to a display status */
function getDeviceStatus(device: IotDevice): DeviceStatus {
  return device.connected ? "Connected" : "Disconnected"
}

/** Format epoch ms → relative time (e.g. "3 min ago") */
function formatLastActivity(epochMs?: number): string {
  if (!epochMs) return "—"
  const diff = Date.now() - epochMs
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/** Format epoch ms → readable date (e.g. "31/03/2026 10:30") */
function formatCreatedDate(epochMs?: number): string {
  if (!epochMs) return "—"
  const d = new Date(epochMs)
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function DataHubPage() {
  const { data: devices = [], isLoading, isError, refetch } = useIotDevices()
  const createDevice = useCreateIotDevice()
  const deleteDevice = useDeleteIotDevice()

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("All Status")
  const [selectedDevices, setSelectedDevices] = useState<string[]>([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newGatewayName, setNewGatewayName] = useState("")
  const [newGatewayLabel, setNewGatewayLabel] = useState("")
  
  // Delete confirm state
  const [deviceToDelete, setDeviceToDelete] = useState<IotDevice | null>(null)

  // Credentials view state
  const [deviceForCredentials, setDeviceForCredentials] = useState<IotDevice | null>(null)
  const { data: credentials, isLoading: isCredsLoading } = useIotDeviceCredentials(deviceForCredentials?.id)

  // Copy helper
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Đã copy vào clipboard")
  }

  // Stats
  const stats = useMemo(() => {
    const total = devices.length
    const connected = devices.filter((d) => d.connected === true).length
    const disconnected = total - connected
    return { total, connected, disconnected }
  }, [devices])

  // Filtered devices
  const filteredDevices = useMemo(() => {
    return devices.filter((device) => {
      // Search filter
      const matchesSearch =
        searchQuery === "" ||
        device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        device.label?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        device.id.toLowerCase().includes(searchQuery.toLowerCase())

      // Status filter
      const status = getDeviceStatus(device)
      const matchesStatus =
        statusFilter === "All Status" || status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [devices, searchQuery, statusFilter])

  // Handle card click to filter
  const handleCardClick = (status: string) => {
    if (status === "total") {
      setStatusFilter("All Status")
    } else if (status === "connected") {
      setStatusFilter("Connected")
    } else if (status === "disconnected") {
      setStatusFilter("Disconnected")
    }
  }

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDevices(filteredDevices.map((d) => d.id))
    } else {
      setSelectedDevices([])
    }
  }

  // Handle select single
  const handleSelectDevice = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedDevices((prev) => [...prev, id])
    } else {
      setSelectedDevices((prev) => prev.filter((dId) => dId !== id))
    }
  }

  // Get status badge
  const getStatusBadge = (device: IotDevice) => {
    const status = getDeviceStatus(device)
    switch (status) {
      case "Connected":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Connected
          </Badge>
        )
      case "Disconnected":
        return (
          <Badge className="bg-yellow-500/15 text-yellow-500 border-yellow-500/30 gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
            Disconnected
          </Badge>
        )
    }
  }

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-muted/50 border flex items-center justify-center">
              <Radio className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                Settings {">"} DataHub
              </h1>
              <p className="text-sm text-muted-foreground">
                Quản lý IoT Gateways, kết nối ThingsBoard và device credentials
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isLoading}
              className="gap-2"
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              Refresh
            </Button>
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Create Gateway
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-primary/50",
              statusFilter === "All Status" && "border-primary"
            )}
            onClick={() => handleCardClick("total")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                <span className="text-2xl font-bold text-foreground">{stats.total}</span>
                <span className="text-sm text-muted-foreground">Total Gateways</span>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-emerald-500/50",
              statusFilter === "Connected" && "border-emerald-500"
            )}
            onClick={() => handleCardClick("connected")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Wifi className="w-4 h-4 text-emerald-500" />
                <span className="text-2xl font-bold text-foreground">{stats.connected}</span>
                <span className="text-sm text-muted-foreground">Connected</span>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-yellow-500/50",
              statusFilter === "Disconnected" && "border-yellow-500"
            )}
            onClick={() => handleCardClick("disconnected")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <WifiOff className="w-4 h-4 text-yellow-500" />
                <span className="text-2xl font-bold text-foreground">{stats.disconnected}</span>
                <span className="text-sm text-muted-foreground">Disconnected</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search device name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-64 bg-muted/30 border"
              />
            </div>

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 min-w-[160px] justify-between">
                  {statusFilter}
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[160px]">
                {["All Status", "Connected", "Disconnected"].map((status) => (
                  <DropdownMenuItem
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className="flex items-center justify-between"
                  >
                    {status}
                    {statusFilter === status && <Check className="h-4 w-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <span className="text-sm text-muted-foreground">
            Showing {filteredDevices.length} device{filteredDevices.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Error State */}
        {isError && (
          <Card className="border-red-500/30 bg-red-500/5">
            <CardContent className="p-4 flex items-center gap-3 text-red-500">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p className="text-sm">Không thể tải danh sách devices. Vui lòng kiểm tra kết nối và thử lại.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="ml-auto shrink-0">
                Thử lại
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-4 text-left w-12">
                      <Checkbox
                        checked={
                          filteredDevices.length > 0 &&
                          selectedDevices.length === filteredDevices.length
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Name
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Label
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Type
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Profile
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Last Activity
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Created
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="p-12 text-center">
                        <div className="flex items-center justify-center gap-2 text-muted-foreground">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Đang tải danh sách devices...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredDevices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-12 text-center text-muted-foreground">
                        {devices.length === 0
                          ? "Chưa có device nào. Vui lòng tạo gateway trên ThingsBoard."
                          : "Không tìm thấy device nào phù hợp với bộ lọc."}
                      </td>
                    </tr>
                  ) : (
                    filteredDevices.map((device) => (
                      <tr
                        key={device.id}
                        className="border-b hover:bg-muted/20 transition-colors"
                      >
                        <td className="p-4">
                          <Checkbox
                            checked={selectedDevices.includes(device.id)}
                            onCheckedChange={(checked) =>
                              handleSelectDevice(device.id, checked as boolean)
                            }
                          />
                        </td>
                        <td className="p-4 text-sm font-medium text-foreground">
                          {device.name}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {device.label || <span className="italic">—</span>}
                        </td>
                        <td className="p-4">
                          <Badge variant="secondary" className="text-xs font-mono">
                            {device.type || "DEVICE"}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {device.profile || "—"}
                        </td>
                        <td className="p-4">{getStatusBadge(device)}</td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {formatLastActivity(device.lastActivityTime)}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {formatCreatedDate(device.createdTime)}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              onClick={() => setDeviceForCredentials(device)}
                            >
                              <Key className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => setDeviceToDelete(device)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Gateway Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted/50 border flex items-center justify-center">
                <Radio className="h-5 w-5 text-muted-foreground" />
              </div>
              Create New Gateway
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="gateway-name" className="text-xs uppercase tracking-wider text-muted-foreground">
                Gateway Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="gateway-name"
                placeholder="e.g. Gateway-LineA-01"
                value={newGatewayName}
                onChange={(e) => setNewGatewayName(e.target.value)}
                className="bg-muted/30"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newGatewayName.trim()) {
                    createDevice.mutate(
                      { 
                        name: newGatewayName.trim(),
                        ...(newGatewayLabel.trim() ? { label: newGatewayLabel.trim() } : {})
                      },
                      {
                        onSuccess: () => {
                          setNewGatewayName("")
                          setNewGatewayLabel("")
                          setIsCreateModalOpen(false)
                        },
                      }
                    )
                  }
                }}
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="gateway-label" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Gateway Label
                </Label>
                <span className="text-xs text-muted-foreground">(optional)</span>
              </div>
              <Input
                id="gateway-label"
                placeholder="e.g. Factory A - Line 1"
                value={newGatewayLabel}
                onChange={(e) => setNewGatewayLabel(e.target.value)}
                className="bg-muted/30"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newGatewayName.trim()) {
                    createDevice.mutate(
                      { 
                        name: newGatewayName.trim(),
                        ...(newGatewayLabel.trim() ? { label: newGatewayLabel.trim() } : {})
                      },
                      {
                        onSuccess: () => {
                          setNewGatewayName("")
                          setNewGatewayLabel("")
                          setIsCreateModalOpen(false)
                        },
                      }
                    )
                  }
                }}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                createDevice.mutate(
                  { 
                    name: newGatewayName.trim(),
                    ...(newGatewayLabel.trim() ? { label: newGatewayLabel.trim() } : {})
                  },
                  {
                    onSuccess: () => {
                      setNewGatewayName("")
                      setNewGatewayLabel("")
                      setIsCreateModalOpen(false)
                    },
                  }
                )
              }}
              disabled={!newGatewayName.trim() || createDevice.isPending}
            >
              {createDevice.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              {createDevice.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={!!deviceToDelete} onOpenChange={(open) => !open && setDeviceToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa Gateway</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa gateway{' '}
              <span className="font-semibold text-foreground">
                {deviceToDelete?.name}
              </span>
              ? Hành động này không thể hoàn tác và gateway sẽ bị ngắt kết nối khỏi hệ thống.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteDevice.isPending}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault() // prevent auto close because we manage state
                if (deviceToDelete) {
                  deleteDevice.mutate(deviceToDelete.id, {
                    onSuccess: () => {
                      setDeviceToDelete(null)
                    }
                  })
                }
              }}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground focus:ring-destructive"
              disabled={deleteDevice.isPending}
            >
              {deleteDevice.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                'Xóa'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Credentials Modal */}
      <Dialog open={!!deviceForCredentials} onOpenChange={(open) => !open && setDeviceForCredentials(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted/50 border flex items-center justify-center">
                <Key className="h-5 w-5 text-muted-foreground" />
              </div>
              Thông tin xác thực Gateway
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {isCredsLoading ? (
              <div className="flex justify-center p-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : credentials ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Client ID</Label>
                  <div className="flex items-center gap-2">
                    <Input readOnly value={credentials.clientId} className="bg-muted/30 font-mono text-sm" />
                    <Button variant="outline" size="icon" onClick={() => handleCopy(credentials.clientId)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Username</Label>
                  <div className="flex items-center gap-2">
                    <Input readOnly value={credentials.username} className="bg-muted/30 font-mono text-sm" />
                    <Button variant="outline" size="icon" onClick={() => handleCopy(credentials.username)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {credentials.password && (
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Password</Label>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={credentials.password} className="bg-muted/30 font-mono text-sm" />
                      <Button variant="outline" size="icon" onClick={() => handleCopy(credentials.password!)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-center text-muted-foreground">Không tìm thấy thông tin xác thực.</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeviceForCredentials(null)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
