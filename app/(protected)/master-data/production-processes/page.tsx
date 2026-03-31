"use client"

import { useState, useMemo } from "react"
import { useProducts } from "@/features/products/hooks/useProductsCatalog"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { FileText } from "lucide-react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"

interface ProductionProcess {
  id: string
  code: string
  name: string
  productCode: string
  productName: string
  steps: string
  totalTime: number
  status: "active" | "inactive"
}

const initialProcesses: ProductionProcess[] = [
  { id: "1", code: "QT001", name: "Quy trình bánh răng côn M4", productCode: "SP001", productName: "Bánh răng côn M4", steps: "Phay → Tiện → Nhiệt luyện → Mài → Kiểm tra", totalTime: 450, status: "active" },
  { id: "2", code: "QT002", name: "Quy trình trục truyền động", productCode: "SP002", productName: "Trục truyền động", steps: "Tiện → Phay → Mài → Kiểm tra", totalTime: 320, status: "active" },
  { id: "3", code: "QT003", name: "Quy trình vỏ hộp số", productCode: "SP003", productName: "Vỏ hộp số", steps: "Phay → Kiểm tra → Đóng gói", totalTime: 180, status: "active" },
  { id: "4", code: "QT004", name: "Quy trình khớp nối mềm", productCode: "SP004", productName: "Khớp nối mềm", steps: "Tiện → Mài → Kiểm tra", totalTime: 210, status: "active" },
]

const columns: Column<ProductionProcess>[] = [
  {
    key: "code",
    header: "MÃ QUY TRÌNH",
    render: (item) => <span className="text-primary font-medium">{item.code}</span>,
  },
  {
    key: "name",
    header: "TÊN QUY TRÌNH",
  },
  {
    key: "productName",
    header: "SẢN PHẨM",
  },
  {
    key: "steps",
    header: "CÁC CÔNG ĐOẠN",
    className: "max-w-xs truncate",
  },
  {
    key: "totalTime",
    header: "TỔNG TG (giây)",
    render: (item) => <span>{item.totalTime}</span>,
  },
  {
    key: "status",
    header: "TRẠNG THÁI",
    render: (item) => <StatusBadge status={item.status} />,
  },
]

export default function ProductionProcessesPage() {
  const { data: products = [] } = useProducts()
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("md-edit")
  const canDelete = hasPermission("md-delete")
  const canViewMd = hasPermission("md-view")
  const [processes, setProcesses] = useState<ProductionProcess[]>(initialProcesses)

  const formFields: FormField[] = useMemo(
    () => [
      {
        key: "code",
        label: "Mã quy trình",
        type: "text",
        placeholder: "VD: QT001",
        required: true,
      },
      {
        key: "name",
        label: "Tên quy trình",
        type: "text",
        placeholder: "Nhập tên quy trình",
        required: true,
      },
      {
        key: "productCode",
        label: "Sản phẩm",
        type: "select",
        required: true,
        options: products.map((p) => ({
          value: p.code,
          label: `${p.code} - ${p.name}`,
        })),
      },
      {
        key: "steps",
        label: "Các công đoạn",
        type: "textarea",
        placeholder: "VD: Phay → Tiện → Mài → Kiểm tra",
        required: true,
      },
      {
        key: "totalTime",
        label: "Tổng thời gian (giây)",
        type: "number",
        placeholder: "Nhập tổng thời gian",
        required: true,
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
    ],
    [products]
  )
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ProductionProcess | null>(null)
  const [deletingItem, setDeletingItem] = useState<ProductionProcess | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: ProductionProcess) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: ProductionProcess) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = (data: Record<string, unknown>) => {
    const product = products.find((p: any) => p.code === data.productCode)
    const withDerived = {
      ...data,
      productName: product?.name || "",
    }

    if (editingItem) {
      setProcesses((prev) =>
        prev.map((item) =>
          item.id === editingItem.id ? ({ ...item, ...withDerived } as ProductionProcess) : item
        )
      )
    } else {
      const newItem: ProductionProcess = {
        id: `pp-${Date.now()}`,
        code: String(data.code),
        name: String(data.name),
        productCode: String(data.productCode),
        productName: product?.name || "",
        steps: String(data.steps),
        totalTime: Number(data.totalTime),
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
        title="Quy trình sản xuất"
        description="Quản lý danh mục quy trình sản xuất cho từng sản phẩm trong hệ thống MES"
        icon={FileText}
        iconColor="bg-status-running/15 text-status-running"
        totalRecords={processes.length}
      >
        <DataTable
          columns={columns}
          data={processes}
          searchPlaceholder="Tìm kiếm theo tên hoặc mã quy trình..."
          onAdd={canEdit ? handleAdd : undefined}
          onEdit={canEdit ? handleEdit : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          allowImport={canEdit}
          allowExport={canViewMd}
          exportFileName="quy_trinh_san_xuat"
          displayKey="name"
          secondaryKey="productCode"
        />
      </MasterDataLayout>

      <FormDialog<ProductionProcess>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Quy trình sản xuất"
        description="Nhập thông tin quy trình sản xuất"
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

