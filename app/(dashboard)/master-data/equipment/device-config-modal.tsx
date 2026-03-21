"use client"

import { useState, useEffect } from "react"
import { Device } from "@/lib/types"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Loader2, Zap, X, FileText, Link as LinkIcon, Box, Activity, Pencil, ChevronDown, Plus } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useGateways, useUpdateDevice, useDeviceVariables, useUpdateDeviceVariables } from "@/features/device/hooks/useDevices"
import { useAreas } from "@/features/master-data/hooks/useMasterData"
import { DeviceVariable } from "@/lib/api/device.api"

interface Props {
  device: Device | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeviceConfigModal({ device, open, onOpenChange }: Props) {
  const [activeTab, setActiveTab] = useState("iot")
  const [form, setForm] = useState<Partial<Device>>({})
  const [productionMode, setProductionMode] = useState<'accumulative'|'batch'>('accumulative')

  const { data: areas = [] } = useAreas()
  const { data: gateways = [] } = useGateways()
  const updateMutation = useUpdateDevice()
  const updateVariablesMutation = useUpdateDeviceVariables()
  
  // OEE Variables state
  const { data: serverVariables = [], isLoading: loadingVariables } = useDeviceVariables(device?._id || device?.id || '')
  const [variables, setVariables] = useState<Partial<DeviceVariable>[]>([])
  const [lastDeviceId, setLastDeviceId] = useState<string | null>(null)

  // Sync form state when device changes
  useEffect(() => {
    if (device) {
      setForm({
        key: device.key || '',
        deviceName: device.deviceName || '',
        areaName: device.areaName || '',
        description: device.description || device.technicalSpecifications || '',
        status: device.status || 'active',
        purchaseDate: device.purchaseDate ? device.purchaseDate.split('T')[0] : new Date().toISOString().split('T')[0],
        gatewayId: device.gatewayId || '',
      })
    }
  }, [device])

  // Sync variables state when server data loads or device changes
  useEffect(() => {
    const currentId = device?._id || (device as any)?.id
    if (loadingVariables || !currentId) return

    // Only sync when device ID changes to avoid infinite loops
    if (currentId !== lastDeviceId) {
      if (serverVariables && serverVariables.length > 0) {
        setVariables(serverVariables)
      } else {
        // Default initial variables if none found on server
        setVariables([
          { oeeVariable: 'Machine Status', tbKey: 'machine_state', dataType: 'Integer', unit: '-' },
          { oeeVariable: 'Output Counter', tbKey: 'output_count', dataType: 'Integer', unit: 'pcs' },
        ])
      }
      setLastDeviceId(currentId)
    }
  }, [serverVariables, loadingVariables, device?._id, lastDeviceId])


  const submitting = updateMutation.isPending || updateVariablesMutation.isPending

  const handleSubmit = async () => {
    if (!device) return
    if (!form.deviceName || !form.areaName) {
       toast.error('Vui lòng điền các trường bắt buộc ở Thông tin chung')
       return
    }

    try {
      const dto = { ...form }
      
      // Auto-populate tbDeviceId if a gateway is selected
      if (dto.gatewayId) {
         const selectedGw = gateways.find(gw => gw._id === dto.gatewayId || gw.id === dto.gatewayId)
         if (selectedGw && selectedGw.tbDeviceId) {
            dto.tbDeviceId = selectedGw.tbDeviceId
         }
      }

      const deviceId = device._id! || (device as any).id
      
      // Update Device Info
      await updateMutation.mutateAsync({ id: deviceId, dto: dto as any })
      
      // Update OEE Variables
      await updateVariablesMutation.mutateAsync({ 
        deviceId, 
        variables: variables.filter(v => v.oeeVariable && v.tbKey) as any 
      })

      toast.success('Cập nhật cấu hình thiết bị thành công')
      onOpenChange(false)
    } catch (e: any) {
      // Hook handled
    }
  }

  const handleAddVariable = () => {
    setVariables([...variables, { oeeVariable: '', tbKey: '', dataType: 'Integer', unit: '-' }])
  }

  const handleRemoveVariable = (index: number) => {
    setVariables(variables.filter((_, i) => i !== index))
  }

  const handleVariableChange = (index: number, field: keyof DeviceVariable, value: string) => {
    const newVars = [...variables]
    newVars[index] = { ...newVars[index], [field]: value }
    setVariables(newVars)
  }

  if (!device) return null

  const selectedGateway = gateways.find(gw => gw._id === form.gatewayId || gw.id === form.gatewayId)

  // Dummy mock data for Live UI representation
  const variablesMapping = [
    { oee: 'Machine Status', key: 'machine_state', type: 'Integer', unit: '-', val: '1 (Running)' },
    { oee: 'Output Counter', key: 'output_count', type: 'Integer', unit: 'pcs', val: '1,247' },
    { oee: 'Current Speed', key: 'machine_speed', type: 'Float', unit: 'rpm', val: '2,480' },
    { oee: 'Temperature', key: 'spindle_temp', type: 'Float', unit: '°C', val: '64.2' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* [&>button]:hidden removes the generic absolute close button from Shadcn DialogContext */}
      <DialogContent className="sm:max-w-[1300px] w-[95vw] p-0 bg-white border-0 shadow-2xl overflow-hidden flex flex-col sm:h-[90vh] md:h-[95vh] [&>button]:hidden rounded-2xl">
        <DialogTitle className="sr-only">Edit Equipment: {device.deviceName}</DialogTitle>
        <DialogDescription className="sr-only">Detailed equipment configuration across three tabs.</DialogDescription>

        {/* Modal Header */}
        <DialogHeader className="p-5 border-b border-gray-100 flex-row items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2">
              <div className={cn("w-2.5 h-2.5 rounded-full shadow-sm", form.status === 'active' ? "bg-emerald-400" : "bg-red-400")} />
              <h2 className="text-[19px] font-extrabold text-gray-900 tracking-tight">{form.deviceName || 'Unnamed'}</h2>
            </div>
            {/* Hardcoded 01 as in mockup for aesthetic */}
            <span className="text-gray-900 font-extrabold text-lg">01</span>
            
            <span className="bg-teal-100 text-teal-700 font-bold text-[11px] px-2 py-0.5 rounded uppercase tracking-wider">
              {form.key}
            </span>
            <span className="text-[13px] text-gray-500 font-medium">{form.areaName || 'Chưa thuộc khu vực'}</span>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" className="h-8 px-4 text-xs font-semibold bg-gray-50 text-gray-500 border-gray-200 pointer-events-none rounded-lg">
              <Pencil className="w-3 h-3 mr-1.5" /> Sửa
            </Button>
            <button 
              onClick={() => onOpenChange(false)} 
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors border border-transparent hover:border-gray-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0 bg-[#fbfbfb]">
          <div className="px-8 border-b border-gray-200 bg-white shrink-0">
            <TabsList className="bg-transparent h-auto p-0 gap-8">
              <TabsTrigger 
                value="general" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-teal-500 data-[state=active]:text-teal-600 text-gray-400 font-bold py-4 px-1 transition-colors"
              >
                <FileText className="w-4 h-4 mr-2" /> Thông tin chung
              </TabsTrigger>
              <TabsTrigger 
                value="iot" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-[#00c5aa] data-[state=active]:text-[#00c5aa] text-gray-400 font-bold py-4 px-1 transition-colors"
              >
                <LinkIcon className="w-4 h-4 mr-2" /> IoT Mapping & Cấu hình biến
              </TabsTrigger>
              <TabsTrigger 
                value="product" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-teal-500 data-[state=active]:text-teal-600 text-gray-400 font-bold py-4 px-1 transition-colors"
              >
                <Box className="w-4 h-4 mr-2" /> Sản phẩm & Chu kỳ
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            
            {/* ===================== TAB 1: THÔNG TIN CHUNG ===================== */}
            <TabsContent value="general" className="mt-0 p-8">
               <div className="max-w-4xl mx-auto bg-white p-10 rounded-3xl border border-gray-200 shadow-sm space-y-8">
                 <div>
                   <h3 className="text-xl font-bold text-gray-900 border-b border-gray-100 pb-5">Thông số cơ bản</h3>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-x-12 gap-y-8">
                    <div className="space-y-3">
                       <Label className="text-[13px] font-bold text-gray-700 uppercase tracking-wide">Mã thiết bị</Label>
                       <Input disabled value={form.key} className="bg-gray-50 border-gray-200 h-12 text-base font-medium rounded-xl" />
                       <p className="text-[11px] text-gray-400 italic font-medium">Mã thiết bị không thể thay đổi</p>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[13px] font-bold text-gray-700 uppercase tracking-wide">Tên thiết bị <span className="text-red-500">*</span></Label>
                       <Input value={form.deviceName} onChange={e => setForm({...form, deviceName: e.target.value})} className="border-gray-300 h-12 text-base font-medium rounded-xl focus:ring-teal-500/20 focus:border-teal-500" />
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[13px] font-bold text-gray-700 uppercase tracking-wide">Phân xưởng <span className="text-red-500">*</span></Label>
                       <Select value={form.areaName} onValueChange={v => setForm({...form, areaName: v})}>
                         <SelectTrigger className="border-gray-300 h-12 text-base font-medium rounded-xl focus:ring-teal-500/20 focus:border-teal-500"><SelectValue /></SelectTrigger>
                         <SelectContent>
                           {areas.filter(a => a.levelId === 'lv3').map(a => (
                             <SelectItem key={a._id} value={a.areaName as string}>{a.areaName}</SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[13px] font-bold text-gray-700 uppercase tracking-wide">Ngày mua / Lắp đặt</Label>
                       <Input type="date" value={form.purchaseDate} onChange={e => setForm({...form, purchaseDate: e.target.value})} className="border-gray-300 h-12 text-base font-medium rounded-xl focus:ring-teal-500/20 focus:border-teal-500" />
                    </div>
                 </div>

                 <div className="space-y-3 pt-2">
                    <Label className="text-[13px] font-bold text-gray-700 uppercase tracking-wide">Mô tả / Thông số kỹ thuật</Label>
                    <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="min-h-[120px] border-gray-300 text-base font-medium rounded-xl p-4 focus:ring-teal-500/20 focus:border-teal-500" />
                 </div>

                 <div className="pt-8 mt-4 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      <h4 className="text-lg font-bold text-gray-900">Trạng thái hoạt động</h4>
                      <p className="text-sm text-gray-500 mt-1 font-medium">Thiết bị đang vận hành và ghi nhận tiến trình OEE</p>
                    </div>
                    <Switch checked={form.status === 'active'} onCheckedChange={c => setForm({...form, status: c ? 'active' : 'inactive'})} className="data-[state=checked]:bg-emerald-500" />
                 </div>
               </div>
            </TabsContent>

            {/* ===================== TAB 2: IOT MAPPING ===================== */}
            <TabsContent value="iot" className="mt-0 p-8 space-y-10 max-w-5xl mx-auto">
              {/* SELECT DATA SOURCE GATEWAY */}
              <section className="space-y-4">
                <h3 className="text-[12px] font-extrabold text-gray-800 uppercase tracking-wide">SELECT DATA SOURCE GATEWAY</h3>
                <div className="grid grid-cols-2 gap-4">
                  {gateways.length === 0 && (
                    <div className="col-span-2 p-6 text-center border-2 border-dashed border-gray-200 rounded-xl bg-white">
                      <p className="text-gray-500 text-sm font-medium">Chưa có Data Gateway nào được cấu hình trong hệ thống.</p>
                    </div>
                  )}

                  {gateways.slice(0, 4).map((gw, idx) => {
                    // For mock purposes, giving alternate error status just strictly like the user's image where GW-0043 is Error
                    const isSelected = form.gatewayId === gw._id || form.gatewayId === gw.id;
                    const isErrorMock = idx === 2; // GW-0043 is 3rd in screenshot
                    return (
                      <div 
                        key={gw._id || gw.id} 
                        onClick={() => setForm({...form, gatewayId: gw._id || gw.id})}
                        className={cn(
                          "relative p-5 rounded-xl border-2 transition-all cursor-pointer bg-white group hover:shadow-md",
                          isSelected ? "border-[#00c5aa] shadow-sm" : "border-gray-100 hover:border-teal-100"
                        )}
                      >
                        {isSelected && <div className="absolute top-0 left-0 w-1 h-full bg-[#00c5aa] rounded-l-xl opacity-20" />}
                        <div className="text-[11px] font-bold text-gray-400 mb-1">{gw.key || `GW-004${idx+1}`}</div>
                        <div className="font-bold text-[14px] text-gray-800 mb-4">{gw.gatewayName || gw.deviceName}</div>
                        <div className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold transition-colors",
                          !isErrorMock ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                        )}>
                          <Activity className="w-3 h-3 mr-1.5" /> {!isErrorMock ? 'Online' : 'Error'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* CURRENT DATA SOURCE */}
              <section>
                <div className="bg-white rounded-2xl border border-[#b2ebe4] p-6 shadow-[0_4px_16px_rgba(0,197,170,0.06)] relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-6 flex justify-end">
                     <span className="bg-[#00c5aa] text-white px-3 py-1 rounded text-xs font-bold shadow-sm inline-flex items-center gap-1.5">
                       Online
                     </span>
                  </div>
                  
                  <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">CURRENT DATA SOURCE</div>
                  <div className="text-[16px] font-extrabold text-gray-900 mb-5">
                    {selectedGateway ? `IoT-${selectedGateway.key} (${selectedGateway.gatewayName})` : 'Chưa chọn Data Source'}
                  </div>

                  <div className="flex items-center gap-6 mt-6">
                    <Button className="bg-[#009baf] hover:bg-[#008ba0] text-white font-bold h-9 px-4 rounded-md shadow flex items-center gap-2">
                       <Zap className="w-4 h-4 fill-current" /> Sync from TB
                    </Button>
                    <span className="text-[13px] text-gray-400 font-medium">Last synced: Today 14:31:05</span>
                  </div>
                </div>
              </section>

              {/* OEE VARIABLES */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-extrabold text-gray-800 uppercase tracking-wide">OEE VARIABLES</h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleAddVariable}
                    className="h-8 text-[11px] font-bold border-teal-200 text-teal-600 hover:bg-teal-50 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Thêm biến
                  </Button>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#f9fafc] border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-[12px] font-extrabold text-gray-800 w-[25%]">OEE Variable</th>
                        <th className="px-6 py-4 text-[12px] font-extrabold text-gray-800 w-[25%]">TB Telemetry Key</th>
                        <th className="px-6 py-4 text-[12px] font-extrabold text-gray-800 w-[15%]">Data Type</th>
                        <th className="px-6 py-4 text-[12px] font-extrabold text-gray-800 w-[15%]">Unit</th>
                        <th className="px-6 py-4 text-[12px] font-extrabold text-gray-800 w-[10%] text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {variables.map((v, i) => (
                        <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-4 py-3">
                            <Input 
                              value={v.oeeVariable} 
                              onChange={e => handleVariableChange(i, 'oeeVariable', e.target.value)}
                              className="h-9 border-transparent hover:border-gray-200 focus:border-teal-500 bg-transparent transition-all font-bold text-gray-800 text-[13px]"
                              placeholder="e.g. Machine Status"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <Input 
                              value={v.tbKey} 
                              onChange={e => handleVariableChange(i, 'tbKey', e.target.value)}
                              className="h-9 font-mono text-gray-500 text-[13px] border-transparent hover:border-gray-200 focus:border-teal-500 bg-transparent transition-all"
                              placeholder="e.g. state"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <Select 
                              value={v.dataType} 
                              onValueChange={val => handleVariableChange(i, 'dataType', val)}
                            >
                              <SelectTrigger className="h-9 border-transparent hover:border-gray-200 bg-transparent text-[11px] font-bold">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="String">String</SelectItem>
                                <SelectItem value="Integer">Integer</SelectItem>
                                <SelectItem value="Float">Float</SelectItem>
                                <SelectItem value="Boolean">Boolean</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-4 py-3">
                            <Input 
                              value={v.unit} 
                              onChange={e => handleVariableChange(i, 'unit', e.target.value)}
                              className="h-9 text-gray-500 font-medium text-[13px] border-transparent hover:border-gray-200 focus:border-teal-500 bg-transparent transition-all"
                              placeholder="-"
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleRemoveVariable(i)}
                              className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {variables.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-gray-400 italic">
                            Chưa bản cấu hình biến nào. Nhấn "Thêm biến" để bắt đầu.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Live TB Data */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-bold text-gray-800">Live TB Data</h3>
                  <span className="text-[12px] text-gray-400 font-medium">Updated: Just now</span>
                </div>
                <div className="grid grid-cols-4 gap-4">
                   {variables.map((v, idx) => (
                      <div key={'live-'+idx} className="bg-white border border-[#e2ecea] p-5 rounded-xl text-left shadow-sm">
                         <div className="text-[12px] font-bold text-gray-400 mb-2">{v.oeeVariable}</div>
                         <div className="text-[18px] font-extrabold text-gray-900">-</div>
                      </div>
                   ))}
                   {variables.length === 0 && (
                     <div className="col-span-4 p-8 text-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                       <p className="text-gray-400 text-sm">Chưa có biến nào được cấu hình</p>
                     </div>
                   )}
                </div>
              </section>

              {/* DANH SÁCH BIẾN & QUY TẮC TRẠNG THÁI */}
              <section>
                 <div className="flex items-center justify-between py-4 border-b border-gray-200 cursor-pointer group">
                   <h3 className="text-[12px] font-extrabold text-gray-800 uppercase tracking-wide group-hover:text-teal-600 transition-colors">DANH SÁCH BIẾN & QUY TẮC TRẠNG THÁI</h3>
                   <ChevronDown className="w-5 h-5 text-gray-400 group-hover:text-teal-600 transition-colors" />
                 </div>
              </section>

              {/* CHẾ ĐỘ ĐẾM SẢN LƯỢNG */}
              <section className="space-y-4 pb-8">
                <div className="space-y-1">
                  <h3 className="text-[12px] font-extrabold text-gray-800 uppercase tracking-wide">CHẾ ĐỘ ĐẾM SẢN LƯỢNG</h3>
                  <p className="text-[13px] text-gray-500">Chọn cách thức để tính toán số lượng sản xuất và tổng trong OEE</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div 
                    onClick={() => setProductionMode('accumulative')}
                    className={cn(
                      "p-6 rounded-xl border-2 transition-all cursor-pointer bg-white",
                      productionMode === 'accumulative' ? "border-[#00c5aa] shadow-sm" : "border-gray-100 hover:border-gray-200"
                    )}
                  >
                     <div className="font-extrabold text-gray-900 text-[14px] mb-8">Tích luỹ (Accumulative)</div>
                     <div className="text-[13px] text-gray-500 font-medium">Giá trị liên tục tăng lên từ thiết bị</div>
                  </div>
                  <div 
                    onClick={() => setProductionMode('batch')}
                    className={cn(
                      "p-6 rounded-xl border-2 transition-all cursor-pointer bg-white",
                      productionMode === 'batch' ? "border-[#00c5aa] shadow-sm" : "border-gray-100 hover:border-gray-200"
                    )}
                  >
                     <div className="font-extrabold text-gray-900 text-[14px] mb-8">Theo mẻ (Batch / Reset)</div>
                     <div className="text-[13px] text-gray-500 font-medium">Mỗi sớm giờ để lấy giá trị và reset về 0</div>
                  </div>
                </div>
              </section>
            </TabsContent>

            {/* ===================== TAB 3: SP & CHU KỲ ===================== */}
            <TabsContent value="product" className="mt-0 p-8">
               <div className="flex flex-col items-center justify-center py-20 bg-white border border-gray-100 rounded-2xl shadow-sm text-center">
                  <div className="w-16 h-16 bg-teal-50 text-teal-500 flex items-center justify-center rounded-2xl mb-4">
                    <Box className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Cấu hình Sản phẩm & Chu kỳ</h3>
                  <p className="text-gray-500 max-w-sm">Tính năng đang được phát triển. Tạm thời thông tin này sẽ được lấy mặc định từ hệ thống ERP/MES.</p>
               </div>
            </TabsContent>
          </div>

          <div className="p-6 border-t border-gray-200 bg-white flex items-center justify-end gap-4 shrink-0">
            <Button 
              variant="outline" 
              className="bg-white text-gray-600 border-gray-300 hover:bg-gray-50 font-bold px-8 h-11 text-[13px] rounded-lg"
              onClick={() => onOpenChange(false)}
            >
              Đóng
            </Button>
            <Button 
              className="bg-[#00c5aa] hover:bg-[#00a68f] text-white font-bold px-8 h-11 text-[13px] border-none shadow-[0_4px_12px_rgba(0,197,170,0.3)] rounded-lg active:scale-95 transition-all"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Lưu thay đổi
            </Button>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
