'use client'

import React, { useState } from 'react'
import { X, Pencil, ClipboardList, Link2, Package, LayoutGrid } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IoTMappingTab } from "@/components/masters-data/iot-mapping-tab"

interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  tbIotDeviceId?: string
  description: string
  status: 'active' | 'inactive'
  purchaseDate: string
}

type DetailTab = "general" | "iot" | "products"

interface EquipmentDetailModalProps {
  item: Equipment
  isOpen: boolean
  onClose: () => void
  onEdit: (item: Equipment, e: React.MouseEvent) => void
}

export function EquipmentDetailModal({ item, isOpen, onClose, onEdit }: EquipmentDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("general")

  if (!isOpen) return null

  const tabs: { id: DetailTab; label: string; icon: React.ElementType }[] = [
    { id: "general", label: "Thông tin chung", icon: ClipboardList },
    { id: "iot", label: "IoT Mapping & Cấu hình biến", icon: Link2 },
    { id: "products", label: "Sản phẩm & Chu kỳ", icon: Package },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative z-10 flex flex-col bg-card border border-border rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className={cn("w-2 h-2 rounded-full shrink-0", item.status === "active" ? "bg-[#10B981] animate-pulse" : "bg-[#6B7280]")} />
            <h2 className="text-base font-bold font-mono text-foreground truncate">{item.name}</h2>
            <span className="px-2 py-0.5 rounded bg-secondary font-mono text-[11px] text-[#00C2A8] shrink-0">{item.code}</span>
            <span className="text-xs text-muted-foreground shrink-0">{item.areaName}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={(e) => onEdit(item, e)} className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border border-border bg-secondary text-muted-foreground hover:text-foreground transition-colors">
              <Pencil size={11} /> Sửa
            </button>
            <button onClick={onClose} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors ml-1">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-0 px-5 border-b border-border shrink-0">
          {tabs.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap",
                  activeTab === t.id ? "border-[#00C2A8] text-[#00C2A8] font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon size={13} />
                {t.label}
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
                  <InfoRow label="Ngày mua" value={item.purchaseDate} />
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

          {activeTab === "iot" && (
            <div className="h-full">
              <IoTMappingTab 
                machineId={item.id} 
                machineName={item.name}
                tbIotDeviceId={item.tbIotDeviceId}
                linkedDevice={item.code} // Using code as placeholder for linkedDevice
              />
            </div>
          )}

          {activeTab === "products" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="p-3 rounded-full bg-secondary mb-3">
                <Package size={24} className="text-muted-foreground" />
              </div>
              <h3 className="text-sm font-medium text-foreground">Sản phẩm & Chu kỳ</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">Cấu hình các sản phẩm chạy trên máy này và chu kỳ sản xuất tiêu chuẩn.</p>
            </div>
          )}
        </div>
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
