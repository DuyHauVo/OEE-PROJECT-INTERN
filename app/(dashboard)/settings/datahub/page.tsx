"use client"

import { useState, useEffect, useCallback } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Network,
  Database,
  Search,
  Plus,
  Copy,
  Eye,
  Settings,
  MoreVertical,
  ChevronRight,
  Wifi,
  AlertCircle,
  CheckCircle2,
  Clock,
  Radio,
  ExternalLink,
  Loader2,
  Trash2,
  RefreshCw
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Gateway, EntityGroup } from "@/lib/types"

// Protocol Options
const PROTOCOLS = [
  { value: "MQTT", label: "MQTT (Standard)" },
  { value: "HTTP", label: "HTTP (Standard)" },
]

import {
  useGateways,
  useGatewayGroups,
  useCreateGateway,
  useDeleteGateway,
  useGatewayAttributes
} from "@/features/gateway/hooks/useGateways"

function GatewayRow({ gw, onDelete }: { gw: Gateway, onDelete: (id: string) => void }) {
  const localId = gw._id || gw.id;
  // We only enable the hook if we know it has a tbDeviceId
  const hasTbDeviceId = !!(gw.tbDeviceId && gw.tbDeviceId !== 'undefined');
  const { data: attrs } = useGatewayAttributes(hasTbDeviceId ? localId : null, { refetchInterval: 10000 });
  
  let isLive = false;
  let lastSeenFormatted = 'N/A';

  if (attrs) {
      // TB Attributes can be an object: { client: [], server: [], shared: [] } or a flat array depending on keys.
      // We'll flatten everything into one lookup list.
      const raw = attrs as any;
      const flattenedAttrs: any[] = Array.isArray(raw) ? raw : [
         ...(raw.client || []),
         ...(raw.server || []),
         ...(raw.shared || [])
      ];

      const activeAttr = flattenedAttrs.find(a => a.key === 'active');
      if (activeAttr) {
         isLive = activeAttr.value === true;
         // If we found the 'active' attribute, we treat it as authoritative
         const isOk = isLive;
         const displayStatus = isLive ? 'Online' : 'Offline';
         const lastConnectAttr = flattenedAttrs.find(a => a.key === 'lastConnectTime' || a.key === 'lastActivityTime');
         if (lastConnectAttr && lastConnectAttr.value) {
            lastSeenFormatted = new Date(parseInt(lastConnectAttr.value)).toLocaleString();
         }

         return (
            <tr className="hover:bg-accent/5 transition-colors border-b border-border/50 last:border-0 group">
              <td className="p-5 text-center">
                 <Checkbox className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
              </td>
              <td className="p-5 font-mono text-sm text-muted-foreground">{gw.gatewayId}</td>
              <td className="p-5 text-sm font-bold text-foreground uppercase tracking-tight">{gw.gatewayName}</td>
              <td className="p-5">
                <Badge className={cn("rounded-md border font-bold text-[10px] px-2 py-0.5", "bg-accent/10 text-accent border-accent/20")}>
                  {gw.protocol || 'MQTT'}
                </Badge>
              </td>
              <td className="p-5">
                <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors overflow-hidden max-w-[150px]">
                  <span className="truncate">{gw.tbDeviceId || 'N/A'}</span>
                </div>
              </td>
              <td className="p-5">
                <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground uppercase">
                  <span>{gw.accessToken || "••••••••••••••••"}</span>
                </div>
              </td>
              <td className="p-5 text-[10px] text-muted-foreground">{gw.areaName}</td>
              <td className="p-5">
                <div className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider w-fit",
                  isOk ? "bg-success/10 text-success border-success/20" : "bg-danger/10 text-danger border-danger/20"
                )}>
                  <div className={cn("w-1.5 h-1.5 rounded-full", isOk ? "bg-success" : "bg-danger")} />
                  {displayStatus}
                </div>
              </td>
              <td className="p-5 text-xs text-muted-foreground font-medium whitespace-nowrap">{lastSeenFormatted}</td>
              <td className="p-5 text-right border-l border-border/30">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon" onClick={() => onDelete(gw._id || gw.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg">
                     <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </td>
            </tr>
         );
      }
  }

  const isOk = gw.status === 'active';
  const displayStatus = gw.status === 'active' ? 'Running' : 'Inactive';

  return (
    <tr 
      className="hover:bg-accent/5 transition-colors border-b border-border/50 last:border-0 group"
    >
      <td className="p-5 text-center">
         <Checkbox className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
      </td>
      <td className="p-5 font-mono text-sm text-muted-foreground">{gw.gatewayId}</td>
      <td className="p-5 text-sm font-bold text-foreground uppercase tracking-tight">{gw.gatewayName}</td>
      <td className="p-5">
        <Badge className={cn(
          "rounded-md border font-bold text-[10px] px-2 py-0.5",
          "bg-accent/10 text-accent border-accent/20"
        )}>
          {gw.protocol || 'MQTT'}
        </Badge>
      </td>
      <td className="p-5">
        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors overflow-hidden max-w-[150px]">
          <span className="truncate">{gw.tbDeviceId || 'N/A'}</span>
          {gw.tbDeviceId && (
            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary shrink-0">
              <ExternalLink className="h-3 w-3" />
            </Button>
          )}
        </div>
      </td>
      <td className="p-5">
        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground uppercase">
          <span>{gw.accessToken || "••••••••••••••••"}</span>
          <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary">
            <Eye className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary">
            <Copy className="h-3 w-3" />
          </Button>
        </div>
      </td>
      <td className="p-5 text-[10px] text-muted-foreground">{gw.areaName}</td>
      <td className="p-5">
        <div className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider w-fit",
          isOk ? "bg-success/10 text-success border-success/20" : "bg-danger/10 text-danger border-danger/20"
        )}>
          <div className={cn("w-1.5 h-1.5 rounded-full", isOk ? "bg-success" : "bg-danger")} />
          {displayStatus}
        </div>
      </td>
      <td className="p-5 text-xs text-muted-foreground font-medium whitespace-nowrap">{lastSeenFormatted}</td>
      <td className="p-5 text-right border-l border-border/30">
        <div className="flex items-center justify-end gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => onDelete(gw._id || gw.id)}
            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
          >
             <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg">
             <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  )
}

export default function DataHubSettings() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isConnectDialogOpen, setIsConnectDialogOpen] = useState(false)

  // React Query Hooks
  const { data: gateways = [], isLoading: loadingGateways } = useGateways()
  const { data: entityGroups = [] } = useGatewayGroups()
  const createMutation = useCreateGateway()
  const deleteMutation = useDeleteGateway()

  // Form state
  const [form, setForm] = useState({
    gatewayId: "",
    gatewayName: "",
    areaName: "System",
    accessToken: "",
    entityGroupId: "all",
    tbDeviceId: ""
  })

  const resetForm = () => {
    setForm({
      gatewayId: "",
      gatewayName: "",
      areaName: "System",
      accessToken: "",
      entityGroupId: "all",
      tbDeviceId: ""
    })
  }

  const handleCreateGateway = async (isExisting = false) => {
    if (!form.gatewayId || !form.gatewayName || (isExisting && !form.tbDeviceId)) {
      toast.error("Vui lòng nhập đầy đủ thông tin bắt buộc")
      return
    }

    try {
      await createMutation.mutateAsync(form)
      setIsCreateDialogOpen(false)
      setIsConnectDialogOpen(false)
      resetForm()
    } catch (error) {
      // Error is handled in the hook
    }
  }

  const handleDeleteGateway = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa gateway này?")) return
    await deleteMutation.mutateAsync(id)
  }

  const loading = loadingGateways


  const filtered = gateways.filter(gw => 
    gw.gatewayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    gw.gatewayId.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <AppLayout noPadding>
      <div className="flex flex-col h-full bg-background text-foreground overflow-hidden font-sans">
        {/* Header Section */}
        <div className="p-8 pb-4 shrink-0">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-card border border-border shadow-lg">
                <Radio className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-1">
                  <span>Settings</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-foreground/70">DataHub</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">DataHub Configuration</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Quản lý IoT Gateways, kết nối ThingsBoard và device credentials</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="outline"
                onClick={() => setIsConnectDialogOpen(true)}
                className="border-primary/50 text-primary hover:bg-primary/5 font-bold px-6 h-11 transition-all"
              >
                <Database className="mr-2 h-5 w-5" /> Connect Existing
              </Button>
              <Button 
                 onClick={() => setIsCreateDialogOpen(true)}
                 className="bg-primary hover:bg-primary/90 text-white font-bold px-6 h-11 transition-all shadow-lg shadow-primary/20"
              >
                <Plus className="mr-2 h-5 w-5 text-white" /> Create Gateway
              </Button>
            </div>
          </div>

          {/* Create Gateway Dialog */}
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogContent className="sm:max-w-[500px] bg-card border-border">
              <DialogHeader>
                <DialogTitle className="text-primary flex items-center gap-2">
                  <Network className="h-5 w-5" />
                  Tạo IoT Gateway mới
                </DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Đăng ký thiết bị gateway mới và kết nối với ThingsBoard
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Gateway ID (Mã thiết bị)</Label>
                    <Input 
                      placeholder="GW-0001" 
                      value={form.gatewayId}
                      onChange={e => setForm({...form, gatewayId: e.target.value})}
                      className="bg-background border-border"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Tên Gateway</Label>
                    <Input 
                      placeholder="My Gateway" 
                      value={form.gatewayName}
                      onChange={e => setForm({...form, gatewayName: e.target.value})}
                      className="bg-background border-border"
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">ThingsBoard Access Token (Optional)</Label>
                  <Input 
                    placeholder="Tự động tạo nếu để trống" 
                    value={form.accessToken}
                    onChange={e => setForm({...form, accessToken: e.target.value})}
                    className="bg-background border-border"
                  />
                  <p className="text-[10px] text-muted-foreground">Nhập Access Token nếu bạn đã có sẵn thiết bị trên ThingsBoard.</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">ThingsBoard Entity Group</Label>
                  <Select 
                    value={form.entityGroupId} 
                    onValueChange={v => setForm({...form, entityGroupId: v})}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Chọn nhóm thiết bị" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      <SelectItem value="all">Mặc định (All)</SelectItem>
                      {Array.isArray(entityGroups) && entityGroups.map(group => (
                        <SelectItem key={typeof group.id === 'object' ? group.id.id : group.id} value={typeof group.id === 'object' ? group.id.id : group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} disabled={createMutation.isPending}>
                  Hủy
                </Button>
                <Button onClick={() => handleCreateGateway(false)} disabled={createMutation.isPending} className="bg-primary text-white">
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                  Tạo Gateway
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Connect Existing Dialog */}
          <Dialog open={isConnectDialogOpen} onOpenChange={setIsConnectDialogOpen}>
            <DialogContent className="sm:max-w-[500px] bg-card border-border">
              <DialogHeader>
                <DialogTitle className="text-primary flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Kết nối Gateway đã có sẵn
                </DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Liên kết một thiết bị đã tồn tại trên ThingsBoard bằng Device ID
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Gateway ID (Phân danh hệ thống)</Label>
                    <Input 
                      placeholder="GW-0001" 
                      value={form.gatewayId}
                      onChange={e => setForm({...form, gatewayId: e.target.value})}
                      className="bg-background border-border"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Tên Gateway Display</Label>
                    <Input 
                      placeholder="My Existing Gateway" 
                      value={form.gatewayName}
                      onChange={e => setForm({...form, gatewayName: e.target.value})}
                      className="bg-background border-border"
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">ThingsBoard Device ID (UUID)</Label>
                  <Input 
                    placeholder="eee347f0-2442-11f1-b20b-ebd6e4c82acf" 
                    value={form.tbDeviceId}
                    onChange={e => setForm({...form, tbDeviceId: e.target.value})}
                    className="bg-background border-border font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Lấy ID từ URL thiết bị trên ThingsBoard hoặc Attributes.</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">ThingsBoard Access Token (Optional)</Label>
                  <Input 
                    placeholder="Nhập Token hiện tại của thiết bị" 
                    value={form.accessToken}
                    onChange={e => setForm({...form, accessToken: e.target.value})}
                    className="bg-background border-border"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsConnectDialogOpen(false)} disabled={createMutation.isPending}>
                  Hủy
                </Button>
                <Button onClick={() => handleCreateGateway(true)} disabled={createMutation.isPending} className="bg-primary text-white">
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
                  Kết nối
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Stats Summary */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4 shadow-sm hover:border-accent transition-colors">
              <div className="w-2 h-2 rounded-full bg-accent" />
              <div>
                <span className="text-xl font-bold text-foreground mr-2">{gateways.length}</span>
                <span className="text-muted-foreground text-xs font-bold uppercase tracking-wider">Total Gateways</span>
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4 shadow-sm hover:border-success transition-colors">
              <div className="w-2 h-2 rounded-full bg-success" />
              <div>
                <span className="text-xl font-bold text-foreground mr-2">{gateways.filter(g => g.status === 'active').length}</span>
                <span className="text-muted-foreground text-xs font-bold uppercase tracking-wider">Connected</span>
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4 shadow-sm hover:border-warning transition-colors">
              <div className="w-2 h-2 rounded-full bg-warning" />
              <div>
                <span className="text-xl font-bold text-foreground mr-2">0</span>
                <span className="text-muted-foreground text-xs font-bold uppercase tracking-wider">Disconnected</span>
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4 shadow-sm hover:border-danger transition-colors">
              <div className="w-2 h-2 rounded-full bg-danger" />
              <div>
                <span className="text-xl font-bold text-foreground mr-2">0</span>
                <span className="text-muted-foreground text-xs font-bold uppercase tracking-wider">Error</span>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4 flex-1 max-w-2xl">
              <div className="relative group flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Search device name or ID..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-11 h-11 bg-card border-border text-sm focus:ring-1 focus:ring-primary/50 rounded-xl"
                />
              </div>
              <Select defaultValue="all">
                <SelectTrigger className="w-[160px] h-11 bg-card border-border rounded-xl text-sm font-medium">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="running">Running</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="all">
                <SelectTrigger className="w-[160px] h-11 bg-card border-border rounded-xl text-sm font-medium">
                  <SelectValue placeholder="All Protocols" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground">
                  <SelectItem value="all">All Protocols</SelectItem>
                  <SelectItem value="mqtt">MQTT</SelectItem>
                  <SelectItem value="http">HTTP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Showing {filtered.length} devices</span>
          </div>
        </div>

        {/* Table Area */}
        <ScrollArea className="flex-1 px-8 pb-8">
          <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="p-5 w-12 text-center">
                    <Checkbox className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                  </th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Gateway ID</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Gateway Name</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Protocol</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">TB Device ID</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Credential Key</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Linked Machines</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Status</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Last Seen</th>
                  <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-right border-l border-border">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="p-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        <span className="text-muted-foreground animate-pulse">Đang tải danh sách Gateways...</span>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-20 text-center text-muted-foreground italic">
                      Không tìm thấy Gateway nào
                    </td>
                  </tr>
                ) : (
                  filtered.map((gw, idx) => (
                    <GatewayRow key={gw._id || gw.id} gw={gw} onDelete={handleDeleteGateway} />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </div>
    </AppLayout>
  )
}
