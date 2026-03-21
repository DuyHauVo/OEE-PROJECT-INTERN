"use client"

import { useState, useEffect, useCallback } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { MasterDataLayout } from "@/components/oee/master-data-layout"
import { DataTable, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { masterDataApi } from "@/lib/api/master-data.api"
import { type Product } from "@/lib/types"
import { Package, Loader2 } from "lucide-react"
import { toast } from "sonner"

// Define UI Product type to match DataTable requirements
interface UIProduct extends Product {
  id: string
}

const columns: Column<UIProduct>[] = [
  {
    key: "code",
    header: "MÃ SẢN PHẨM",
    render: (item) => (
      <span className="text-primary font-medium">{item.code}</span>
    ),
  },
  {
    key: "name",
    header: "TÊN SẢN PHẨM",
  },
  {
    key: "unit",
    header: "ĐƠN VỊ",
  },
  {
    key: "description",
    header: "MÔ TẢ",
  },
]

const formFields: FormField[] = [
  {
    key: "code",
    label: "Mã sản phẩm",
    type: "text",
    placeholder: "VD: SP001",
    required: true,
  },
  {
    key: "name",
    label: "Tên sản phẩm",
    type: "text",
    placeholder: "Nhập tên sản phẩm",
    required: true,
  },
  {
    key: "unit",
    label: "Đơn vị tính",
    type: "select",
    required: true,
    options: [
      { value: "Cái", label: "Cái" },
      { value: "Bộ", label: "Bộ" },
      { value: "Kg", label: "Kg" },
      { value: "Mét", label: "Mét" },
      { value: "Hộp", label: "Hộp" },
    ],
  },
  {
    key: "description",
    label: "Mô tả",
    type: "textarea",
    placeholder: "Nhập mô tả sản phẩm",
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

export default function ProductsPage() {
  const [products, setProducts] = useState<UIProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<UIProduct | null>(null)
  const [deletingItem, setDeletingItem] = useState<UIProduct | null>(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await masterDataApi.getProducts()
      console.log('Fetched products raw data:', data)
      if (Array.isArray(data)) {
        const uiData = data.map((p: any) => ({ ...p, id: p._id || p.id })) as UIProduct[]
        setProducts(uiData)
      } else {
        console.error('API getProducts không trả về Array', data)
        setProducts([])
      }
    } catch (e: any) {
      toast.error("Lỗi khi tải danh sách sản phẩm: " + e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: UIProduct) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: UIProduct) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = async (data: any) => {
    try {
      if (editingItem && editingItem._id) {
        await masterDataApi.updateProduct(editingItem._id, data)
        toast.success("Cập nhật sản phẩm thành công")
      } else {
        await masterDataApi.createProduct(data)
        toast.success("Thêm sản phẩm mới thành công")
      }
      fetchProducts()
      setFormOpen(false)
    } catch (e: any) {
      toast.error("Lỗi: " + e.message)
      console.error(e)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem || !deletingItem._id) return
    try {
      await masterDataApi.deleteProduct(deletingItem._id)
      toast.success("Xóa sản phẩm thành công")
      fetchProducts()
      setDeleteOpen(false)
    } catch (e: any) {
      // toast.error("Lỗi khi xóa: " + e.message)
      console.error(e)
    }
  }

  return (
    <AppLayout>
      <MasterDataLayout
        title="Sản phẩm"
        description="Quản lý danh mục dữ liệu cơ bản cho module sản phẩm trong hệ thống MES"
        icon={Package}
        iconColor="bg-oee-poor/15 text-oee-poor"
        totalRecords={products.length}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-muted-foreground">Đang tải dữ liệu sản phẩm...</span>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={products}
            searchPlaceholder="Tìm kiếm theo tên hoặc mã sản phẩm..."
            onAdd={handleAdd}
            onEdit={handleEdit}
            onDelete={handleDelete}
            exportFileName="san_pham"
            displayKey="name"
            secondaryKey="code"
          />
        )}
      </MasterDataLayout>

      <FormDialog<UIProduct>
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingItem ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
        description="Nhập thông tin sản phẩm"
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
    </AppLayout>
  )
}
