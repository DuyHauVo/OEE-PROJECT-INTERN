"use client"

import { useMemo, useState } from "react"
import { SystemLayout } from "@/components/oee/system-layout"
import { DataTable, StatusBadge, type Column } from "@/components/oee/data-table"
import { FormDialog, type FormField } from "@/components/oee/form-dialog"
import { DeleteDialog } from "@/components/oee/delete-dialog"
import { Users, Mail, Phone, Building, Key } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { SystemUser as User } from "@/features/system-users/types"
import {
  useSystemUsersQuery,
  useCreateSystemUserMutation,
  useUpdateSystemUserMutation,
  useDeleteSystemUserMutation,
} from "@/features/system-users/hooks/useSystemUsers"
import { useSystemRolesQuery } from "@/features/system-roles/hooks/useSystemRoles"
import { toast } from "sonner"

function MaskedPasswordCell() {
  return (
    <div className="flex items-center gap-2">
      <Key className="h-4 w-4 text-muted-foreground" />
      <span className="font-mono text-sm min-w-[90px]">••••••••</span>
    </div>
  )
}

export default function UsersPage() {
  const { data: users = [], isLoading, isError } = useSystemUsersQuery()
  const { data: roles = [] } = useSystemRolesQuery()
  const createMut = useCreateSystemUserMutation()
  const updateMut = useUpdateSystemUserMutation()
  const deleteMut = useDeleteSystemUserMutation()

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<User | null>(null)
  const [deletingItem, setDeletingItem] = useState<User | null>(null)

  const formFields: FormField[] = useMemo(() => {
    const roleOptions =
      roles.length > 0
        ? roles.map((r) => ({ value: r.id, label: r.name }))
        : [{ value: "", label: "Đang tải vai trò..." }]

    return [
      {
        key: "code",
        label: "Mã nhân viên",
        type: "text",
        placeholder: "VD: USR001",
        required: true,
      },
      {
        key: "displayName",
        label: "Họ và tên",
        type: "text",
        placeholder: "Nhập họ và tên",
        required: true,
      },
      {
        key: "email",
        label: "Email",
        type: "text",
        placeholder: "example@company.com",
        required: true,
      },
      {
        key: "password",
        label: editingItem ? "Mật khẩu mới" : "Mật khẩu",
        type: "password",
        placeholder: editingItem ? "Để trống nếu không đổi" : "Nhập mật khẩu",
        required: !editingItem,
      },
      {
        key: "phone",
        label: "Số điện thoại",
        type: "text",
        placeholder: "0901234567",
        required: true,
      },
      {
        key: "department",
        label: "Phòng ban",
        type: "select",
        required: true,
        options: [
          { value: "Sản xuất", label: "Sản xuất" },
          { value: "Kỹ thuật", label: "Kỹ thuật" },
          { value: "Chất lượng", label: "Chất lượng" },
          { value: "Bảo trì", label: "Bảo trì" },
          { value: "Quản lý", label: "Quản lý" },
        ],
      },
      {
        key: "roleId",
        label: "Vai trò",
        type: "select",
        required: true,
        options: roleOptions,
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
  }, [roles, editingItem])

  const columns: Column<User>[] = [
    {
      key: "code",
      header: "MÃ NV",
      render: (item) => (
        <span className="text-primary font-medium">{item.code}</span>
      ),
    },
    {
      key: "name",
      header: "HỌ TÊN",
      render: (item) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={item.avatar} />
            <AvatarFallback className="bg-blue-100 text-blue-600 text-xs">
              {item.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span className="font-medium">{item.name}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "EMAIL",
      render: (item) => (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Mail className="h-4 w-4" />
          <span>{item.email}</span>
        </div>
      ),
    },
    {
      key: "password",
      header: "MẬT KHẨU",
      render: () => <MaskedPasswordCell />,
    },
    {
      key: "phone",
      header: "SỐ ĐIỆN THOẠI",
      render: (item) => (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Phone className="h-4 w-4" />
          <span>{item.phone}</span>
        </div>
      ),
    },
    {
      key: "department",
      header: "PHÒNG BAN",
      render: (item) => (
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-muted-foreground" />
          <span>{item.department}</span>
        </div>
      ),
    },
    {
      key: "role",
      header: "VAI TRÒ",
      render: (item) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.role === "Admin"
              ? "bg-red-100 text-red-700"
              : item.role === "Quản lý"
                ? "bg-blue-100 text-blue-700"
                : item.role === "Giám sát"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-gray-100 text-gray-700"
          }`}
        >
          {item.role || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "TRẠNG THÁI",
      render: (item) => <StatusBadge status={item.status} />,
    },
  ]

  const handleAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: User) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const handleDelete = (item: User) => {
    setDeletingItem(item)
    setDeleteOpen(true)
  }

  const handleSubmit = async (data: Record<string, unknown>) => {
    try {
      if (editingItem) {
        const pwd = data.password ? String(data.password).trim() : ""
        await updateMut.mutateAsync({
          id: editingItem.id,
          payload: {
            code: String(data.code),
            displayName: String(data.displayName),
            email: String(data.email),
            ...(pwd ? { password: pwd } : {}),
            phone: String(data.phone),
            department: String(data.department),
            roleId: String(data.roleId || ""),
            status: data.status as "active" | "inactive",
          },
        })
        toast.success("Đã cập nhật người dùng")
      } else {
        await createMut.mutateAsync({
          code: String(data.code),
          displayName: String(data.displayName),
          email: String(data.email),
          password: String(data.password),
          phone: String(data.phone),
          department: String(data.department),
          roleId: String(data.roleId || ""),
          status: data.status as "active" | "inactive",
        })
        toast.success("Đã tạo người dùng")
      }
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message
          : undefined
      toast.error(msg || "Thao tác thất bại")
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    try {
      await deleteMut.mutateAsync(deletingItem.id)
      toast.success("Đã xóa người dùng")
      setDeleteOpen(false)
      setDeletingItem(null)
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message
          : undefined
      toast.error(msg || "Không thể xóa")
    }
  }

  const handleExportExcel = () => {
    console.log("Exporting users data to Excel")
  }

  const formInitial = editingItem
    ? {
        ...editingItem,
        displayName: editingItem.displayName ?? editingItem.name,
        password: "",
        roleId: editingItem.roleId || "",
      }
    : undefined

  return (
    <>
      <SystemLayout
        title="Tạo tài khoản người dùng"
        description="Quản lý tài khoản người dùng trong hệ thống OEE"
        icon={Users}
        iconColor="bg-blue-500/15 text-blue-600"
        totalRecords={users.length}
      >
        {isLoading ? (
          <p className="text-sm text-muted-foreground py-8">Đang tải danh sách...</p>
        ) : isError ? (
          <p className="text-sm text-destructive py-8">
            Không tải được dữ liệu. Kiểm tra đăng nhập và quyền tenant.
          </p>
        ) : (
          <DataTable
            columns={columns}
            data={users}
            searchPlaceholder="Tìm kiếm theo tên, mã hoặc email..."
            onAdd={handleAdd}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onExportExcel={handleExportExcel}
            exportFileName="tai_khoan_nguoi_dung"
            displayKey="name"
            secondaryKey="code"
          />
        )}
      </SystemLayout>

      <FormDialog<User>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Tài khoản người dùng"
        description="Nhập thông tin tài khoản người dùng"
        fields={formFields}
        initialData={formInitial}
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
