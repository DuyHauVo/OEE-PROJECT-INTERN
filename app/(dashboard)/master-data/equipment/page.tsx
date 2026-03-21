"use client"

import { useState, useEffect, useCallback } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import {
  Search, Plus, Pencil, Trash2, Loader2, Settings, 
  Activity, Database, Gauge, ChevronRight, Wrench
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

import { Device, ProductionArea as Area } from "@/lib/types"

// ==================== Initial Form State ====================
const EMPTY_FORM: Partial<Device> = {
  key: '',
  deviceName: '',
  areaName: '',
  description: '',
  status: 'active',
  purchaseDate: new Date().toISOString().split('T')[0],
}

// ==================== Page Component ====================
import { useDevices, useCreateDevice, useUpdateDevice, useDeleteDevice, useGateways } from "@/features/device/hooks/useDevices"
import { useAreas } from "@/features/master-data/hooks/useMasterData"
import { DeviceConfigModal } from "./device-config-modal"

export default function EquipmentPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [form, setForm] = useState<Partial<Device>>(EMPTY_FORM)
  
  // Dialog state
  const [formOpen, setFormOpen] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingDevice, setEditingDevice] = useState<Device | null>(null)
  const [deletingDevice, setDeletingDevice] = useState<Device | null>(null)

  // React Query Hooks
  const { data: devices = [], isLoading: loading } = useDevices()
  const { data: areas = [] } = useAreas()
  const createMutation = useCreateDevice()
  const updateMutation = useUpdateDevice()
  const deleteMutation = useDeleteDevice()

  const submitting = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending

  // --------- Filtering & Grouping ---------
  const filtered = devices.filter(d =>
    (d.deviceName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
    (d.key?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
    (d.areaName?.toLowerCase() || "").includes(searchQuery.toLowerCase())
  )

  const workshopAreas = areas.filter(a => a.levelId === 'lv3')
  const groupedDevices = workshopAreas.map(area => ({
    ...area,
    devices: filtered.filter(d => d.areaName === area.areaName)
  })).filter(g => g.devices.length > 0)

  // Include devices not in any workshop area (fallback)
  const otherDevices = filtered.filter(d => !workshopAreas.some(a => a.areaName === d.areaName))
  if (otherDevices.length > 0) {
    groupedDevices.push({
      _id: 'others',
      areaName: 'KHÁC',
      devices: otherDevices
    } as any)
  }

  const stats = {
    total: filtered.length,
    active: filtered.filter(d => d.status === 'active').length,
    inactive: filtered.filter(d => d.status === 'inactive').length
  }

  // --------- Form helpers ---------
  const openAdd = () => {
    setEditingDevice(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (device: Device) => {
    setEditingDevice(device)
    setConfigOpen(true)
  }

  const openDelete = (device: Device) => {
    setDeletingDevice(device)
    setDeleteOpen(true)
  }

  // --------- Submit ---------
  const handleSubmit = async () => {
    if (!form.key || !form.deviceName || !form.areaName) {
      toast.error('Vui lòng điền đầy đủ các trường bắt buộc (*)')
      return
    }
    
    const submissionData = { ...form };
    if (!submissionData.purchaseDate) submissionData.purchaseDate = new Date().toISOString().split('T')[0];
    
    try {
      if (editingDevice) {
        await updateMutation.mutateAsync({ id: editingDevice._id!, dto: submissionData as any })
      } else {
        await createMutation.mutateAsync(submissionData as any)
      }
      setFormOpen(false)
    } catch (err: any) {
      // Handled in hooks
    }
  }

  // --------- Delete ---------
  const handleDelete = async () => {
    if (!deletingDevice) return
    try {
      await deleteMutation.mutateAsync(deletingDevice._id!)
      setDeleteOpen(false)
    } catch (err: any) {
      // Handled in hooks
    }
  }

  return (
    <AppLayout noPadding>
      <div className="flex flex-col h-full bg-background text-foreground overflow-hidden">
        {/* Header Section */}
        <div className="p-8 pb-4 shrink-0">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1">Thiết bị</h1>
              <p className="text-muted-foreground text-sm">Quản lý danh sách thiết bị sản xuất</p>
            </div>
            <Button 
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6 h-11 transition-all shadow-lg shadow-primary/20"
              onClick={openAdd}
            >
              <Plus className="mr-2 h-5 w-5" /> Thêm thiết bị
            </Button>
          </div>

          <div className="flex flex-col gap-6">
            <div className="relative group max-w-2xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
              <Input 
                placeholder="Tìm theo tên hoặc mã thiết bị..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-12 h-12 bg-card border-border text-base focus:ring-1 focus:ring-primary/50 transition-all rounded-xl shadow-inner shadow-black/50"
              />
            </div>
            
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-foreground font-bold">{stats.total}</span>
                <span className="text-muted-foreground">thiết bị</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-border" />
              <div className="flex items-center gap-2">
                <span className="text-success font-bold">{stats.active}</span>
                <span className="text-muted-foreground">hoạt động</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-border" />
              <div className="flex items-center gap-2">
                <span className="text-danger font-bold">{stats.inactive}</span>
                <span className="text-muted-foreground">ngừng</span>
              </div>
            </div>
          </div>
        </div>

        {/* Grouped Content Area */}
        <ScrollArea className="flex-1 px-8 pb-8">
          <div className="space-y-12 mt-4 pb-12">
            {groupedDevices.map(group => (
              <div key={group._id} className="space-y-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{group.areaName}</h2>
                  <Badge className="bg-muted text-muted-foreground border-none px-1.5 h-5 text-[10px] min-w-[20px] justify-center">
                    {group.devices.length}
                  </Badge>
                  <div className="h-px bg-border flex-1 ml-2" />
                </div>
                
                <div className="grid gap-px bg-border/20 rounded-2xl border border-border/50 overflow-hidden shadow-2xl">
                  {group.devices.map(device => (
                    <div 
                      key={device._id}
                      className="group flex items-center justify-between p-5 bg-card hover:bg-accent/5 transition-all cursor-pointer border-b border-border/30 last:border-0"
                      onClick={() => openEdit(device)}
                    >
                      <div className="flex items-center gap-8 flex-1">
                        <div className="flex items-center gap-4 min-w-[120px]">
                          <div className={cn(
                            "w-2 h-2 rounded-full shadow-[0_0_8px]",
                            device.status === 'active' ? "bg-success shadow-success/50" : "bg-danger shadow-danger/50"
                          )} />
                          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-mono font-bold text-xs tracking-tight px-2 py-0.5 rounded-md">
                            {device.key}
                          </Badge>
                        </div>
                        
                        <div className="flex flex-col gap-0.5">
                          <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors uppercase tracking-tight">{device.deviceName}</h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-5">
                        <div className="flex items-center gap-2 bg-muted px-4 py-2 rounded-xl border border-border shadow-sm">
                          <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs font-bold text-muted-foreground">{device.areaName}</span>
                        </div>
                        
                        <div className={cn(
                          "px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider border shadow-sm min-w-[100px] text-center",
                          device.status === 'active' 
                            ? "bg-success/10 text-success border-success/20" 
                            : "bg-danger/10 text-danger border-danger/20"
                        )}>
                          {device.status === 'active' ? "Hoạt động" : "Ngừng"}
                        </div>

                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all ml-4">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-muted-foreground hover:text-foreground hover:bg-accent/10 rounded-xl"
                            onClick={(e) => { e.stopPropagation(); openEdit(device); }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-muted-foreground hover:text-danger hover:bg-danger/10 rounded-xl"
                            onClick={(e) => { e.stopPropagation(); openDelete(device); }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <ChevronRight className="h-5 w-5 text-border group-hover:text-primary/50 ml-2 transition-colors" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {loading && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
                <p className="text-slate-500 font-medium tracking-wide">Đang tải danh sách thiết bị...</p>
              </div>
            )}
            
            {!loading && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 gap-6 bg-slate-900/20 rounded-3xl border border-dashed border-slate-800">
                <div className="p-6 rounded-3xl bg-card">
                  <Wrench className="h-12 w-12 text-muted-foreground" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-bold text-foreground">Không tìm thấy thiết bị</h3>
                  <p className="text-muted-foreground max-w-xs mx-auto">Thử thay đổi từ khóa tìm kiếm hoặc thêm mới thiết bị vào hệ thống.</p>
                </div>
                <Button 
                  className="bg-primary hover:bg-primary/90 text-white"
                  onClick={() => setSearchQuery('')}
                >
                  Xóa bộ lọc
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* ===== Form Dialog ===== */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[480px] p-0 bg-[#F9FAFB] border-border overflow-hidden flex flex-col shadow-lg rounded-xl">
          <div className="p-6 pb-2 border-b border-border/50 bg-white">
            <DialogTitle className="text-xl font-bold text-slate-800">
              {editingDevice ? 'Cập nhật Thiết bị' : 'Thêm mới Thiết bị'}
            </DialogTitle>
            <DialogDescription className="text-slate-500 mt-1 text-sm">
              Nhập thông tin thiết bị sản xuất
            </DialogDescription>
          </div>

          <div className="p-6 space-y-5 flex-1 overflow-y-auto custom-scrollbar">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">Mã thiết bị <span className="text-red-500">*</span></Label>
              <Input 
                value={form.key}
                onChange={e => setForm(f => ({ ...f, key: e.target.value }))}
                className="bg-white border-slate-300 h-10 text-sm focus:border-blue-500 focus:ring-blue-500/20" 
                placeholder="VD: TB001"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">Tên thiết bị <span className="text-red-500">*</span></Label>
              <Input 
                value={form.deviceName}
                onChange={e => setForm(f => ({ ...f, deviceName: e.target.value }))}
                className="bg-white border-slate-300 h-10 text-sm focus:border-blue-500 focus:ring-blue-500/20" 
                placeholder="Nhập tên thiết bị"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">Khu vực <span className="text-red-500">*</span></Label>
              <Select 
                value={form.areaName} 
                onValueChange={v => setForm(f => ({ ...f, areaName: v }))}
              >
                <SelectTrigger className="bg-white border-slate-300 h-10 text-sm">
                  <SelectValue placeholder="Chọn phân xưởng..." />
                </SelectTrigger>
                <SelectContent>
                  {areas.filter(a => a.levelId === 'lv3').map(a => (
                    <SelectItem key={a._id || a.id} value={(a.areaName || a.name) as string}>
                      {a.areaName || a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">Mô tả</Label>
              <Textarea 
                value={form.description || ''}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className="bg-white border-slate-300 h-[100px] resize-none text-sm focus:border-blue-500 focus:ring-blue-500/20" 
                placeholder="Nhập mô tả thiết bị"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">Trạng thái <span className="text-red-500">*</span></Label>
              <Select 
                value={form.status} 
                onValueChange={v => setForm(f => ({ ...f, status: v as 'active'|'inactive' }))}
              >
                <SelectTrigger className="bg-white border-slate-300 h-10 text-sm w-[150px]">
                  <SelectValue placeholder="Hoạt động" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Hoạt động</SelectItem>
                  <SelectItem value="inactive">Ngừng hoạt động</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="p-4 border-t border-border/50 bg-[#F9FAFB] flex items-center justify-end gap-3 shrink-0">
            <Button 
              variant="outline" 
              className="bg-white text-slate-700 border-slate-300 hover:bg-slate-50 font-medium px-6 h-10"
              onClick={() => setFormOpen(false)}
            >
              Hủy Bỏ
            </Button>
            <Button 
              className="bg-[#0a5a9d] hover:bg-[#084b84] text-white font-medium px-8 h-10 border-none shadow-none"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Lưu
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Delete AlertDialog ===== */}
      <DeviceConfigModal 
        open={configOpen} 
        onOpenChange={(open) => {
          setConfigOpen(open);
          if(!open) setEditingDevice(null);
        }} 
        device={editingDevice} 
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="bg-card border-border text-foreground rounded-[2rem] p-10 shadow-2xl">
          <AlertDialogHeader className="space-y-6">
            <div className="h-20 w-20 rounded-[1.5rem] bg-danger/10 flex items-center justify-center text-danger border border-danger/20 shadow-lg shadow-danger/10">
               <Trash2 className="h-9 w-9" />
            </div>
            <div>
              <AlertDialogTitle className="text-3xl font-bold tracking-tight text-foreground">Xác nhận xóa bỏ</AlertDialogTitle>
              <AlertDialogDescription className="text-muted-foreground text-lg mt-3 leading-relaxed">
                Bạn có chắc chắn muốn xóa thiết bị <strong className="text-foreground">"{deletingDevice?.deviceName}"</strong>? 
                <br /><br />
                Hành động này sẽ gỡ bỏ thiết bị khỏi hệ thống và ngừng mọi kết nối dữ liệu OEE. Dữ liệu lịch sử sẽ <span className="text-danger font-bold uppercase">không thể khôi phục</span>.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-10 gap-4">
            <AlertDialogCancel className="bg-muted border-border text-muted-foreground hover:bg-secondary hover:text-foreground h-14 px-8 text-base font-bold rounded-2xl transition-all">Hủy</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-danger hover:bg-danger/90 text-white font-bold h-14 px-10 text-base rounded-2xl transition-all shadow-lg shadow-danger/20 active:scale-95"
            >
              Xác nhận xóa vĩnh viễn
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  )
}
