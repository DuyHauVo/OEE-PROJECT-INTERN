"use client"

import { useState } from "react"
import { Loader2, Settings } from "lucide-react"
import { MasterDataLayout } from "@/components/layout/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/shared/data-table"
import { FormDialog, type FormField } from "@/components/shared/form-dialog"
import { DeleteDialog } from "@/components/shared/delete-dialog"

import { Device, ProductionArea as Area } from "@/lib/types"

import { useDevices, useCreateDevice, useUpdateDevice, useDeleteDevice } from "@/features/device/hooks/useDevices"
import { useAreas } from "@/features/master-data/hooks/useMasterData"
import { DeviceConfigModal } from "@/features/device/components/device-config-modal"

interface UIDevice extends Device {
  id: string
}

const EMPTY_FORM: Partial<Device> = {
  key: '',
  deviceName: '',
  areaName: '',
  description: '',
  status: 'active',
  purchaseDate: new Date().toISOString().split('T')[0],
}

const columns: Column<UIDevice>[] = [
  {
    key: "key",
    header: "MÃ THIẾT BỊ",
    render: (item) => (
      <span className="text-primary font-medium">{item.key}</span>
    ),
  },
  { key: "deviceName", header: "TÊN THIẾT BỊ" },
  { key: "areaName", header: "KHU VỰC" },
  { key: "description", header: "MÔ TẢ" },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status as any} />,
  },
]

export function DeviceFeature() {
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
  const handleSubmit = async (data: any) => {
    try {
      if (editingDevice) {
        await updateMutation.mutateAsync({ id: editingDevice._id || editingDevice.id, dto: data })
      } else {
        await createMutation.mutateAsync(data)
      }
      setFormOpen(false)
    } catch (err: any) {}
  }

  // --------- Delete ---------
  const handleConfirmDelete = async () => {
    if (!deletingDevice) return
    try {
      await deleteMutation.mutateAsync(deletingDevice._id || deletingDevice.id)
      setDeleteOpen(false)
    } catch (err: any) {}
  }

  const uiDevices = devices.map(d => ({ ...d, id: d._id || d.id })) as UIDevice[]

  const formFields: FormField[] = [
    {
      key: "key",
      label: "Mã thiết bị",
      type: "text",
      placeholder: "VD: TB001",
      required: true,
      disabled: !!editingDevice,
    },
    {
      key: "deviceName",
      label: "Tên thiết bị",
      type: "text",
      placeholder: "Nhập tên thiết bị",
      required: true,
    },
    {
      key: "areaName",
      label: "Khu vực",
      type: "select",
      required: true,
      options: areas.filter(a => a.levelId === 'lv4').map(a => ({
        value: (a.areaName || a.name) as string,
        label: (a.areaName || a.name) as string,
      })),
    },
    {
      key: "description",
      label: "Mô tả",
      type: "textarea",
      placeholder: "Nhập mô tả thiết bị",
    },
    {
      key: "status",
      label: "Trạng thái",
      type: "select",
      required: true,
      options: [
        { value: "active", label: "Hoạt động" },
        { value: "inactive", label: "Ngừng hoạt động" },
      ],
    },
  ]

  return (
    <>
      <MasterDataLayout
        title="Thiết bị"
        description="Quản lý danh sách thiết bị sản xuất, cấu hình IoT và kết nối dữ liệu OEE"
        icon={Settings}
        iconColor="bg-primary/15 text-primary"
        totalRecords={uiDevices.length}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu thiết bị...</span>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={uiDevices}
            searchPlaceholder="Tìm kiếm theo tên hoặc mã thiết bị..."
            onAdd={openAdd}
            onEdit={openEdit}
            onDelete={openDelete}
            exportFileName="thiet_bi"
            displayKey="deviceName"
            secondaryKey="key"
          />
        )}
      </MasterDataLayout>

      <FormDialog<UIDevice>
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingDevice ? "Chỉnh sửa thiết bị" : "Thêm thiết bị mới"}
        description="Nhập thông tin cơ bản cho thiết bị"
        fields={formFields}
        initialData={editingDevice || undefined}
        onSubmit={handleSubmit}
        isEditing={!!editingDevice}
      />

      <DeviceConfigModal 
        open={configOpen} 
        onOpenChange={(open) => {
          setConfigOpen(open);
          if(!open) setEditingDevice(null);
        }} 
        device={editingDevice} 
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingDevice?.deviceName || ""}
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}
