"use client"

import { useState } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { masterDataApi } from "@/lib/api/master-data.api"
import { productionApi } from "@/lib/api/production.api"
import { type Product } from "@/lib/types"
import type { NGReason } from "@/lib/types"
import { AlertCircle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useEffect, useCallback } from "react"

// Define UI NGReason type to match DataTable requirements
interface UINGReason extends NGReason {
  id: string
  _id?: string
}

const columns: Column<NGReason>[] = [
  {
    key: "code",
    header: "MÃ LỖI",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  {
    key: "name",
    header: "TÊN NGUYÊN NHÂN NG",
  },
  {
    key: "productApplied",
    header: "SẢN PHẨM",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
]

// This function will be generated inside the component leveraging the dynamic products state
const getFormFields = (productList: Product[]): FormField[] => [
  {
    key: "code",
    label: "Mã lỗi",
    type: "text",
    placeholder: "VD: NG001",
    required: true,
  },
  {
    key: "name",
    label: "Tên nguyên nhân NG",
    type: "text",
    placeholder: "Nhập tên nguyên nhân NG",
    required: true,
  },
  {
    key: "productApplied",
    label: "Sản phẩm áp dụng",
    type: "select",
    required: true,
    options: [
      { value: "Tất cả", label: "Tất cả sản phẩm" },
      ...productList.map(p => ({
        value: p.name,
        label: p.name,
      })),
    ],
  },
  {
    key: "description",
    label: "Mô tả",
    type: "textarea",
    placeholder: "Nhập mô tả nguyên nhân NG",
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

export default function NGReasonsPage() {
  const [reasons, setReasons] = useState<UINGReason[]>([])
  const [productList, setProductList] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<UINGReason | null>(null)
  const [deletingItem, setDeletingItem] = useState<UINGReason | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [reasonsData, productsData] = await Promise.all([
        masterDataApi.getNGReasons(),
        masterDataApi.getProducts()
      ])
      
      const uiReasons = Array.isArray(reasonsData) 
        ? reasonsData.map((item: any) => ({ ...item, id: item._id || item.id })) as UINGReason[]
        : []
      setReasons(uiReasons)
      
      const pList = Array.isArray(productsData) ? productsData : []
      setProductList(pList)
    } catch (e: any) {
      toast.error("Lỗi khi tải dữ liệu: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: UINGReason) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: UINGReason) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = async (data: any) => {
    try {
      if (editingItem && editingItem._id) {
        await masterDataApi.updateNGReason(editingItem._id, data)
        toast.success("Cập nhật nguyên nhân NG thành công")
      } else {
        await masterDataApi.createNGReason(data)
        toast.success("Thêm nguyên nhân NG mới thành công")
      }
      fetchData()
      setFormOpen(false)
    } catch (e: any) {
      console.error(e)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem || !deletingItem._id) return
    try {
      await masterDataApi.deleteNGReason(deletingItem._id)
      toast.success("Xóa nguyên nhân NG thành công")
      fetchData()
      setDeleteOpen(false)
    } catch (e: any) {
      console.error(e)
    }
  }

  const currentFormFields = getFormFields(productList)

  return (
    <AppLayout>
      <MasterDataLayout
        title="Nguyên nhân NG"
        description="Quản lý danh mục dữ liệu cơ bản cho module nguyên nhân NG trong hệ thống MES"
        icon={AlertCircle}
        iconColor="bg-oee-poor/15 text-oee-poor"
        totalRecords={reasons.length}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu nguyên nhân NG...</span>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={reasons}
            searchPlaceholder="Tìm kiếm theo tên hoặc mã lỗi..."
            onAdd={handleAdd}
            onEdit={handleEdit}
            onDelete={handleDelete}
            exportFileName="nguyen_nhan_ng"
            displayKey="name"
            secondaryKey="code"
          />
        )}
      </MasterDataLayout>

      <FormDialog<UINGReason>
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingItem ? "Chỉnh sửa nguyên nhân NG" : "Thêm nguyên nhân NG mới"}
        description="Nhập thông tin nguyên nhân NG"
        fields={currentFormFields}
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
    </AppLayout>
  )
}
