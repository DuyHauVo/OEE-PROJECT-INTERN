'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { X, Pencil, ClipboardList, Link2, Package, LayoutGrid, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IoTMappingTab } from "@/components/masters-data/iot-mapping-tab"
import { Badge } from '@/components/ui/badge'
import { FormDialog, type FormField } from '@/components/oee/form-dialog'
import { DeleteDialog } from '@/components/oee/delete-dialog'
import { useProducts } from '@/features/products/hooks/useProductsCatalog'
import { computeTargetPerHour } from '@/lib/product-cycle'
import {
  type ProductCycle,
  useCreateProductCycle,
  useDeleteProductCycle,
  useProductCycles,
  useUpdateProductCycle,
} from '@/features/asset/hooks/useProductCycles'

interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  tbIotDeviceId?: string
  description: string
  status: 'active' | 'inactive'
}

type DetailTab = "general" | "iot" | "products"

interface EquipmentDetailModalProps {
  item: Equipment
  isOpen: boolean
  onClose: () => void
  onEdit: (item: Equipment, e: React.MouseEvent) => void
  /** Mặc định true — false khi user chỉ có md-view */
  canEdit?: boolean
  canDelete?: boolean
}

export function EquipmentDetailModal({
  item,
  isOpen,
  onClose,
  onEdit,
  canEdit = true,
  canDelete = true,
}: EquipmentDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("general")
  const [isMobileTabOpen, setIsMobileTabOpen] = useState(false)
  const [cycleFormOpen, setCycleFormOpen] = useState(false)
  const [cycleDeleteOpen, setCycleDeleteOpen] = useState(false)
  const [editingCycle, setEditingCycle] = useState<ProductCycle | null>(null)
  const [deletingCycle, setDeletingCycle] = useState<ProductCycle | null>(null)

  const { data: products = [] } = useProducts()
  const { data: productCycles = [] } = useProductCycles(item?.id)
  const createCycle = useCreateProductCycle(item?.id || '')
  const updateCycle = useUpdateProductCycle(item?.id || '')
  const deleteCycle = useDeleteProductCycle(item?.id || '')

  const cycleFormFields: FormField[] = useMemo(
    () => [
      {
        key: 'productId',
        label: 'Sản phẩm',
        type: 'select',
        required: true,
        options: products.map((product) => ({
          value: product.id,
          label: `${product.code} - ${product.name}`,
        })),
      },
      {
        key: 'cycleTimeSec',
        label: 'Chu kỳ chuẩn (giây)',
        type: 'number',
        required: true,
        placeholder: 'VD: 60',
      },
      {
        key: 'quantityFactor',
        label: 'Hệ số quy đổi counter IoT',
        type: 'number',
        required: true,
        placeholder: 'Nhân counter telemetry → SP (mặc định 1)',
      },
      {
        key: '_targetPreview',
        label: 'Sản lượng định mức (SP/giờ)',
        type: 'readonly',
        computeDisplay: (d) => {
          const c = Number(d.cycleTimeSec)
          if (!Number.isFinite(c) || c < 1) return '—'
          return String(computeTargetPerHour(c))
        },
      },
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        required: true,
        options: [
          { value: 'ACTIVE', label: 'Hoạt động' },
          { value: 'INACTIVE', label: 'Ngừng hoạt động' },
        ],
      },
    ],
    [products],
  )

  const cycleFormInitialData = useMemo(() => {
    if (editingCycle) {
      return {
        productId: editingCycle.productId,
        cycleTimeSec: editingCycle.cycleTimeSec,
        quantityFactor: editingCycle.quantityFactor ?? 1,
        status: editingCycle.status,
      }
    }
    return {
      productId: '',
      cycleTimeSec: '' as unknown as number,
      quantityFactor: 1,
      status: 'ACTIVE' as const,
    }
  }, [editingCycle])

  const tabs: { id: DetailTab; label: string; icon: React.ElementType }[] = useMemo(() => {
    const all = [
      { id: "general" as const, label: "Thông tin chung", icon: ClipboardList },
      { id: "iot" as const, label: "IoT Mapping & Cấu hình biến", icon: Link2 },
      { id: "products" as const, label: "Sản phẩm & Chu kỳ", icon: Package },
    ]
    return canEdit ? all : all.filter((t) => t.id === "general")
  }, [canEdit])

  useEffect(() => {
    if (!canEdit && activeTab !== "general") setActiveTab("general")
  }, [canEdit, activeTab])

  if (!isOpen) return null

  const handleAddCycle = () => {
    setEditingCycle(null)
    setCycleFormOpen(true)
  }

  const handleEditCycle = (cycle: ProductCycle) => {
    setEditingCycle(cycle)
    setCycleFormOpen(true)
  }

  const handleDeleteCycle = (cycle: ProductCycle) => {
    setDeletingCycle(cycle)
    setCycleDeleteOpen(true)
  }

  const handleSubmitCycle = async (data: Record<string, unknown>) => {
    const payload = {
      assetId: item.id,
      productId: String(data.productId),
      cycleTimeSec: Number(data.cycleTimeSec),
      quantityFactor: Number(data.quantityFactor),
      status: (String(data.status) === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE') as
        | 'ACTIVE'
        | 'INACTIVE',
    }

    if (editingCycle) {
      await updateCycle.mutateAsync({
        id: editingCycle.id,
        dto: payload,
      })
    } else {
      await createCycle.mutateAsync(payload)
    }
  }

  const handleConfirmDeleteCycle = async () => {
    if (!deletingCycle) return
    await deleteCycle.mutateAsync(deletingCycle.id)
    setDeletingCycle(null)
    setCycleDeleteOpen(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative z-10 flex flex-col bg-card border border-border rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 border-b border-border shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className={cn("w-2 h-2 rounded-full shrink-0", item.status === "active" ? "bg-[#10B981] animate-pulse" : "bg-[#6B7280]")} />
              <h2 className="text-base font-bold font-mono text-foreground truncate" title={item.name}>{item.name}</h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {canEdit && (
                <button onClick={(e) => onEdit(item, e)} className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border border-border bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <Pencil size={11} /> Sửa
                </button>
              )}
              <button onClick={onClose} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors ml-1">
                <X size={16} />
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-2 pl-4">
            <span className="px-2 py-0.5 rounded bg-secondary font-mono text-[11px] text-[#00C2A8] shrink-0">{item.code}</span>
            <span className="text-xs text-muted-foreground truncate">{item.areaName}</span>
          </div>
        </div>

        {/* Mobile Tabs Dropdown */}
        <div className="sm:hidden px-4 py-3 border-b border-border shrink-0 z-20 relative overflow-visible">
          <div 
            onClick={() => setIsMobileTabOpen(!isMobileTabOpen)}
            className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#00C2A8]/10 text-[#00C2A8] font-semibold cursor-pointer border border-[#00C2A8]/20 select-none"
          >
            <div className="flex items-center gap-2">
              {(() => {
                const active = tabs.find((t) => t.id === activeTab)
                const Icon = active?.icon || ClipboardList
                return (
                  <>
                    <Icon size={16} />
                    <span className="truncate text-sm">{active?.label}</span>
                  </>
                )
              })()}
            </div>
            <ChevronDown size={16} className={cn("transition-transform opacity-70", isMobileTabOpen ? "rotate-180" : "rotate-0")} />
          </div>
          
          <div className={cn(
            "absolute top-full mt-1 left-4 right-4 bg-background border border-border rounded-lg shadow-xl overflow-hidden flex flex-col transition-all origin-top",
            isMobileTabOpen ? "opacity-100 visible scale-100" : "opacity-0 invisible scale-95"
          )}>
            {tabs.map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setActiveTab(t.id)
                    setIsMobileTabOpen(false)
                  }}
                  className={cn(
                    "flex items-center gap-2 px-3 py-3 text-[13px] text-left transition-colors",
                    activeTab === t.id 
                      ? "bg-muted/50 text-[#00C2A8] font-medium" 
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden sm:flex w-full items-center gap-0 px-5 border-b border-border shrink-0">
          {tabs.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-2.5 text-[13px] sm:text-sm transition-all sm:border-b-2 text-left whitespace-nowrap",
                  activeTab === t.id 
                    ? "sm:border-[#00C2A8] text-[#00C2A8] font-semibold" 
                    : "text-muted-foreground hover:text-foreground border-transparent hover:border-border"
                )}
              >
                <Icon size={14} className="shrink-0" />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === "general" && (
            <div className="flex flex-col gap-4">
              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">Thông tin thiết bị</p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  <InfoRow label="Mã thiết bị" value={item.code} mono />
                  <InfoRow label="Tên thiết bị" value={item.name} />
                  <InfoRow label="Khu vực sản xuất" value={item.areaName} />
                  <InfoRow label="Trạng thái" value={item.status === 'active' ? 'Hoạt động' : 'Ngừng hoạt động'} />
                </div>
                {item.description && (
                  <div className="mt-4 pt-4 border-t border-border/50">
                    <p className="text-[11px] text-muted-foreground mb-1">Mô tả</p>
                    <p className="text-sm text-foreground leading-relaxed">{item.description}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "iot" && canEdit && (
            <div className="h-full">
              <IoTMappingTab 
                machineId={item.id} 
                machineName={item.name}
                tbIotDeviceId={item.tbIotDeviceId}
                linkedDevice={item.code} // Using code as placeholder for linkedDevice
              />
            </div>
          )}

          {activeTab === "products" && canEdit && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-2">
                <div className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed flex-1">
                  Định mức SP/giờ được tính từ chu kỳ chuẩn. Hệ số IoT dùng quy đổi số đếm thực tế.
                </div>
                <button
                  onClick={handleAddCycle}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-md bg-[#00C2A8] text-black font-semibold hover:bg-[#00C2A8]/90 transition-colors whitespace-nowrap shrink-0 self-end sm:self-auto"
                >
                  <Package size={13} className="shrink-0" />
                  Thêm sản phẩm
                </button>
              </div>

              <div className="block w-full overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm min-w-[800px]">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">STT</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">MÃ SẢN PHẨM</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">TÊN SẢN PHẨM</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">CHU KỲ CHUẨN (GIÂY)</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">HỆ SỐ SẢN LƯỢNG</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">SẢN LƯỢNG ĐỊNH MỨC</th>
                      <th className="px-3 py-2 text-left text-[11px] text-muted-foreground whitespace-nowrap">TRẠNG THÁI</th>
                      <th className="px-3 py-2 text-right text-[11px] text-muted-foreground whitespace-nowrap">HÀNH ĐỘNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productCycles.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-3 py-8 text-center text-xs text-muted-foreground">
                          Chưa có dữ liệu Sản phẩm & Chu kỳ
                        </td>
                      </tr>
                    ) : (
                      productCycles.map((cycle, index) => (
                        <tr key={cycle.id} className="border-t border-border/70">
                          <td className="px-3 py-2 text-xs">{String(index + 1).padStart(2, '0')}</td>
                          <td className="px-3 py-2 text-xs font-semibold text-[#00C2A8]">{cycle.productCode}</td>
                          <td className="px-3 py-2 text-xs">{cycle.productName}</td>
                          <td className="px-3 py-2 text-xs">{cycle.cycleTimeSec}</td>
                          <td className="px-3 py-2 text-xs tabular-nums">
                            {cycle.quantityFactor ?? 1}
                          </td>
                          <td className="px-3 py-2 text-xs tabular-nums">
                            {cycle.targetPerHour} SP/giờ
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              variant="outline"
                              className={
                                cycle.status === 'ACTIVE'
                                  ? 'text-status-running border-status-running/30 bg-status-running/10'
                                  : 'text-destructive border-destructive/30 bg-destructive/10'
                              }
                            >
                              {cycle.status === 'ACTIVE' ? 'Hoạt động' : 'Ngừng hoạt động'}
                            </Badge>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-1">
                              {canEdit && (
                                <button
                                  onClick={() => handleEditCycle(cycle)}
                                  className="px-2 py-1 rounded border border-border text-xs text-muted-foreground hover:text-foreground"
                                >
                                  Sửa
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteCycle(cycle)}
                                  className="px-2 py-1 rounded border border-border text-xs text-destructive hover:bg-destructive/10"
                                >
                                  Xóa
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <FormDialog
          open={cycleFormOpen}
          onOpenChange={setCycleFormOpen}
          title="Sản phẩm & Chu kỳ"
          description="Định mức SP/giờ chỉ từ chu kỳ chuẩn; hệ số dùng khi quy đổi số đếm IoT thành sản lượng."
          fields={cycleFormFields}
          initialData={cycleFormInitialData}
          onSubmit={handleSubmitCycle}
          isEditing={!!editingCycle}
        />

        <DeleteDialog
          open={cycleDeleteOpen}
          onOpenChange={setCycleDeleteOpen}
          title={deletingCycle?.productName || ''}
          description={`Bạn có chắc chắn muốn xóa khai báo "${deletingCycle?.productCode || ''}"?`}
          onConfirm={handleConfirmDeleteCycle}
        />
      </div>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string, value: string, mono?: boolean }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground mb-1">{label}</p>
      <p className={cn("text-sm font-medium text-foreground", mono && "font-mono")}>{value}</p>
    </div>
  )
}
