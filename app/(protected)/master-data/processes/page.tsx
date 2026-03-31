"use client"

import { useState } from "react"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { Wrench } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"

interface Process {
  id: string
  code: string
  name: string
  description: string
  cycleTime: number
  unit: string
  status: "active" | "inactive"
}

const initialProcesses: Process[] = [
  { id: "1", code: "CD001", name: "Phay CNC", description: "Gia công phay trên máy CNC", cycleTime: 120, unit: "giây/sp", status: "active" },
  { id: "2", code: "CD002", name: "Tiện CNC", description: "Gia công tiện trên máy CNC", cycleTime: 90, unit: "giây/sp", status: "active" },
  { id: "3", code: "CD003", name: "Mài", description: "Mài bề mặt chi tiết", cycleTime: 60, unit: "giây/sp", status: "active" },
  { id: "4", code: "CD004", name: "Nhiệt luyện", description: "Xử lý nhiệt cho chi tiết", cycleTime: 3600, unit: "giây/mẻ", status: "active" },
  { id: "5", code: "CD005", name: "Kiểm tra", description: "Kiểm tra chất lượng", cycleTime: 30, unit: "giây/sp", status: "active" },
  { id: "6", code: "CD006", name: "Đóng gói", description: "Đóng gói sản phẩm", cycleTime: 15, unit: "giây/sp", status: "active" },
]

const columns: Column<Process>[] = [
  {
    key: "code",
    header: "MÃ CÔNG ĐOẠN",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN CÔNG ĐOẠN",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
  {
    key: "cycleTime",
    header: "CYCLE TIME",
    render: (item) => <span>{item.cycleTime} {item.unit}</span>,
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

const formFields: FormField[] = [
  {
    key: "code",
    label: "Mã công đoạn",
    type: "text",
    placeholder: "VD: CD001",
    required: true,
  },
  {
    key: "name",
    label: "Tên công đoạn",
    type: "text",
    placeholder: "Nhập tên công đoạn",
    required: true,
  },
  {
    key: "cycleTime",
    label: "Cycle Time",
    type: "number",
    placeholder: "Nhập cycle time",
    required: true,
  },
  {
    key: "unit",
    label: "Đơn vị",
    type: "select",
    required: true,
    options: [
      { value: "giây/sp", label: "Giây/sản phẩm" },
      { value: "giây/mẻ", label: "Giây/mẻ" },
      { value: "phút/sp", label: "Phút/sản phẩm" },
    ],
  },
  {
    key: "description",
    label: "Mô tả",
    type: "textarea",
    placeholder: "Nhập mô tả công đoạn",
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

export default function ProcessesPage() {
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")
  const [processes, setProcesses] = useState<Process[]>(initialProcesses)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Process | null>(null)
  const [deletingItem, setDeletingItem] = useState<Process | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: Process) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: Process) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    if (editingItem) {
      setProcesses((prev) =>
        prev.map((item) => (item.id === editingItem.id ? ({ ...item, ...data } as Process) : item))
      )
    } else {
      const newItem: Process = {
        id: `proc-${Date.now()}`,
        code: String(data.code),
        name: String(data.name),
        description: String(data.description || ""),
        cycleTime: Number(data.cycleTime),
        unit: String(data.unit),
        status: data.status as "active" | "inactive",
      }
      setProcesses((prev) => [...prev, newItem])
    }
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      setProcesses((prev) => prev.filter((item) => item.id !== deletingItem.id))
    }
  }

  return (
    <>
      <MasterDataLayout
        title="Dữ liệu công đoạn"
        description="Quản lý danh mục dữ liệu cơ bản cho module công đoạn sản xuất trong hệ thống MES"
        icon={Wrench}
        iconColor="bg-accent text-accent-foreground"
        totalRecords={processes.length}
      >
        <DataTable
          columns={columns}
          data={processes}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã công đoạn..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="cong_doan"
          displayKey="name"
          secondaryKey="code"
        />
      </MasterDataLayout>

      <FormDialog<Process>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Công đoạn"
        description="Nhập thông tin công đoạn sản xuất"
        fields={formFields}
        initialData={editingItem || undefined}
        onSubmit={handleSubmit}
        isEditing={!!editingItem}
      />

      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deletingItem?.name || ""}
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}

