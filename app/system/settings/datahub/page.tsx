"use client"

import { useState, useMemo } from "react"
import { AppLayout } from "@/components/oee/app-layout"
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
  Radio,
  Plus,
  Search,
  ChevronDown,
  MoreHorizontal,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Check,
  Info,
} from "lucide-react"

// Types
type GatewayStatus = "Running" | "Disconnected" | "Error"
type Protocol = "MQTT" | "HTTP" | "CoAP"

interface Gateway {
  id: string
  gatewayId: string
  gatewayName: string
  protocol: Protocol
  tbDeviceId: string
  credentialKey: string
  linkedMachines: string[]
  status: GatewayStatus
  lastSeen: string
}

// Mock data
const initialGateways: Gateway[] = [
  {
    id: "1",
    gatewayId: "GW-0041",
    gatewayName: "Gateway-LineA-01",
    protocol: "MQTT",
    tbDeviceId: "tb-a9f2c1d4-e8...",
    credentialKey: "aK9x2mPqL5nR8vBw",
    linkedMachines: ["CNC-01", "CNC-02", "Laser-05"],
    status: "Running",
    lastSeen: "1 min ago",
  },
  {
    id: "2",
    gatewayId: "GW-0042",
    gatewayName: "Gateway-LineB-02",
    protocol: "MQTT",
    tbDeviceId: "tb-b3d7e2f6-c9...",
    credentialKey: "bL3y7nQsM2pT6wCx",
    linkedMachines: ["Press-02", "Weld-03"],
    status: "Running",
    lastSeen: "3 min ago",
  },
  {
    id: "3",
    gatewayId: "GW-0043",
    gatewayName: "Gateway-LineC-03",
    protocol: "HTTP",
    tbDeviceId: "tb-c8a1f9e2-d7...",
    credentialKey: "cM5z8oRtN4qU7xDy",
    linkedMachines: ["Assy-04", "Robot-06"],
    status: "Error",
    lastSeen: "45 min ago",
  },
  {
    id: "4",
    gatewayId: "GW-0044",
    gatewayName: "Gateway-Backup-04",
    protocol: "MQTT",
    tbDeviceId: "tb-d2e5b3a7-f1...",
    credentialKey: "dN6a9pStO5rV8yEz",
    linkedMachines: [],
    status: "Running",
    lastSeen: "2 min ago",
  },
]

export default function DataHubPage() {
  const [gateways, setGateways] = useState<Gateway[]>(initialGateways)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("All Status")
  const [protocolFilter, setProtocolFilter] = useState<string>("All Protocols")
  const [selectedGateways, setSelectedGateways] = useState<string[]>([])
  const [showCredentials, setShowCredentials] = useState<Record<string, boolean>>({})
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newGatewayName, setNewGatewayName] = useState("")
  const [newGatewayProtocol, setNewGatewayProtocol] = useState<Protocol>("MQTT")

  // Stats
  const stats = useMemo(() => {
    const total = gateways.length
    const connected = gateways.filter((g) => g.status === "Running").length
    const disconnected = gateways.filter((g) => g.status === "Disconnected").length
    const error = gateways.filter((g) => g.status === "Error").length
    return { total, connected, disconnected, error }
  }, [gateways])

  // Filtered gateways
  const filteredGateways = useMemo(() => {
    return gateways.filter((gateway) => {
      // Search filter
      const matchesSearch =
        searchQuery === "" ||
        gateway.gatewayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        gateway.gatewayId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        gateway.tbDeviceId.toLowerCase().includes(searchQuery.toLowerCase())

      // Status filter
      const matchesStatus =
        statusFilter === "All Status" || gateway.status === statusFilter

      // Protocol filter
      const matchesProtocol =
        protocolFilter === "All Protocols" || gateway.protocol === protocolFilter

      return matchesSearch && matchesStatus && matchesProtocol
    })
  }, [gateways, searchQuery, statusFilter, protocolFilter])

  // Handle card click to filter
  const handleCardClick = (status: string) => {
    if (status === "total") {
      setStatusFilter("All Status")
    } else if (status === "connected") {
      setStatusFilter("Running")
    } else if (status === "disconnected") {
      setStatusFilter("Disconnected")
    } else if (status === "error") {
      setStatusFilter("Error")
    }
  }

  // Toggle credential visibility
  const toggleCredentialVisibility = (id: string) => {
    setShowCredentials((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedGateways(filteredGateways.map((g) => g.id))
    } else {
      setSelectedGateways([])
    }
  }

  // Handle select single
  const handleSelectGateway = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedGateways((prev) => [...prev, id])
    } else {
      setSelectedGateways((prev) => prev.filter((gId) => gId !== id))
    }
  }

  // Create new gateway
  const handleCreateGateway = () => {
    if (!newGatewayName.trim()) return

    const newId = (gateways.length + 1).toString()
    const gatewayNumber = (gateways.length + 41).toString().padStart(4, "0")
    const tbDeviceId = `tb-${Math.random().toString(36).substring(2, 10)}-${Math.random().toString(36).substring(2, 4)}...`
    const credentialKey = Array(16)
      .fill(0)
      .map(() => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random() * 62)])
      .join("")

    const newGateway: Gateway = {
      id: newId,
      gatewayId: `GW-${gatewayNumber}`,
      gatewayName: newGatewayName,
      protocol: newGatewayProtocol,
      tbDeviceId,
      credentialKey,
      linkedMachines: [],
      status: "Running",
      lastSeen: "Just now",
    }

    setGateways((prev) => [...prev, newGateway])
    setNewGatewayName("")
    setNewGatewayProtocol("MQTT")
    setIsCreateModalOpen(false)
  }

  // Delete gateway
  const handleDeleteGateway = (id: string) => {
    setGateways((prev) => prev.filter((g) => g.id !== id))
    setSelectedGateways((prev) => prev.filter((gId) => gId !== id))
  }

  // Get protocol badge color
  const getProtocolColor = (protocol: Protocol) => {
    switch (protocol) {
      case "MQTT":
        return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
      case "HTTP":
        return "bg-yellow-500/15 text-yellow-500 border-yellow-500/30"
      case "CoAP":
        return "bg-purple-500/15 text-purple-500 border-purple-500/30"
    }
  }

  // Get status badge
  const getStatusBadge = (status: GatewayStatus) => {
    switch (status) {
      case "Running":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Running
          </Badge>
        )
      case "Disconnected":
        return (
          <Badge className="bg-yellow-500/15 text-yellow-500 border-yellow-500/30 gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
            Disconnected
          </Badge>
        )
      case "Error":
        return (
          <Badge className="bg-red-500/15 text-red-500 border-red-500/30 gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Error
          </Badge>
        )
    }
  }

  return (
    <AppLayout>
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
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-primary hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Gateway
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4">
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
              statusFilter === "Running" && "border-emerald-500"
            )}
            onClick={() => handleCardClick("connected")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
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
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                <span className="text-2xl font-bold text-foreground">{stats.disconnected}</span>
                <span className="text-sm text-muted-foreground">Disconnected</span>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-red-500/50",
              statusFilter === "Error" && "border-red-500"
            )}
            onClick={() => handleCardClick("error")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="text-2xl font-bold text-foreground">{stats.error}</span>
                <span className="text-sm text-muted-foreground">Error</span>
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
                <Button variant="outline" className="gap-2 min-w-[140px] justify-between">
                  {statusFilter}
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[160px]">
                {["All Status", "Running", "Disconnected", "Error"].map((status) => (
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

            {/* Protocol Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 min-w-[140px] justify-between">
                  {protocolFilter}
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[160px]">
                {["All Protocols", "MQTT", "HTTP", "CoAP"].map((protocol) => (
                  <DropdownMenuItem
                    key={protocol}
                    onClick={() => setProtocolFilter(protocol)}
                    className="flex items-center justify-between"
                  >
                    {protocol}
                    {protocolFilter === protocol && <Check className="h-4 w-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <span className="text-sm text-muted-foreground">
            Showing {filteredGateways.length} device{filteredGateways.length !== 1 ? "s" : ""}
          </span>
        </div>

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
                          filteredGateways.length > 0 &&
                          selectedGateways.length === filteredGateways.length
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Gateway ID
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Gateway Name
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Protocol
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      TB Device ID
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Credential Key
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Linked Machines
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Last Seen
                    </th>
                    <th className="p-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGateways.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-12 text-center text-muted-foreground">
                        No gateways found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredGateways.map((gateway) => (
                      <tr
                        key={gateway.id}
                        className="border-b hover:bg-muted/20 transition-colors"
                      >
                        <td className="p-4">
                          <Checkbox
                            checked={selectedGateways.includes(gateway.id)}
                            onCheckedChange={(checked) =>
                              handleSelectGateway(gateway.id, checked as boolean)
                            }
                          />
                        </td>
                        <td className="p-4 text-sm font-mono text-muted-foreground">
                          {gateway.gatewayId}
                        </td>
                        <td className="p-4 text-sm font-medium text-foreground">
                          {gateway.gatewayName}
                        </td>
                        <td className="p-4">
                          <Badge className={cn("font-mono text-xs", getProtocolColor(gateway.protocol))}>
                            {gateway.protocol}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono text-muted-foreground">
                              {gateway.tbDeviceId}
                            </span>
                            <button
                              onClick={() => copyToClipboard(gateway.tbDeviceId)}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono text-muted-foreground">
                              {showCredentials[gateway.id]
                                ? gateway.credentialKey
                                : "••••••••••••"}
                            </span>
                            <button
                              onClick={() => toggleCredentialVisibility(gateway.id)}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              {showCredentials[gateway.id] ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => copyToClipboard(gateway.credentialKey)}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {gateway.linkedMachines.length > 0 ? (
                              gateway.linkedMachines.map((machine) => (
                                <Badge
                                  key={machine}
                                  variant="secondary"
                                  className="text-xs font-mono"
                                >
                                  {machine}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-sm text-muted-foreground italic">
                                Unlinked
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">{getStatusBadge(gateway.status)}</td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {gateway.lastSeen}
                        </td>
                        <td className="p-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDeleteGateway(gateway.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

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
                  Gateway Name
                </Label>
                <Input
                  id="gateway-name"
                  placeholder="e.g. Gateway-LineD-05"
                  value={newGatewayName}
                  onChange={(e) => setNewGatewayName(e.target.value)}
                  className="bg-muted/30"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="protocol" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Protocol
                </Label>
                <Select
                  value={newGatewayProtocol}
                  onValueChange={(v) => setNewGatewayProtocol(v as Protocol)}
                >
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MQTT">MQTT</SelectItem>
                    <SelectItem value="HTTP">HTTP</SelectItem>
                    <SelectItem value="CoAP">CoAP</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Recommended for real-time telemetry streaming
                </p>
              </div>

              <div className="rounded-lg border bg-muted/20 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Info className="h-4 w-4 text-primary" />
                  What happens next?
                </div>
                <ol className="text-sm text-muted-foreground space-y-1 ml-6 list-decimal">
                  <li>A new ThingsBoard device will be provisioned via API</li>
                  <li>A unique TB Device ID will be assigned</li>
                  <li>An Access Credential Key will be generated for authentication</li>
                </ol>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateGateway} disabled={!newGatewayName.trim()}>
                <Plus className="h-4 w-4 mr-2" />
                Create & Provision
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  )
}
