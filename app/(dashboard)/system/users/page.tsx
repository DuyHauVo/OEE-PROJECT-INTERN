"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { DataTable, StatusBadge, type Column } from "@/components/shared/data-table"
import { FormDialog, type FormField } from "@/components/shared/form-dialog"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { Users, Mail, Phone, Building, Eye, EyeOff, Key } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

interface User {
  id: string
  code: string
  name: string
  email: string
  password: string
  phone: string
  department: string
  role: string
  avatar?: string
  status: "active" | "inactive"
  createdAt: string
}

const initialUsers: User[] = [
  {
    id: "u-1",
    code: "USR001",
    name: "Nguyễn Văn An",
    email: "an.nguyen@company.com",
    password: "An@123456",
    phone: "0901234567",
    department: "Sản xuất",
    role: "Quản lý",
    status: "active",
    createdAt: "2024-01-15",
  },
  {
    id: "u-2",
    code: "USR002",
    name: "Trần Thị Bình",
    email: "binh.tran@company.com",
    password: "Binh@2024",
    phone: "0912345678",
    department: "Kỹ thuật",
    role: "Nhân viên",
    status: "active",
    createdAt: "2024-02-20",
  },
  {
    id: "u-3",
    code: "USR003",
    name: "Lê Hoàng Cường",
    email: "cuong.le@company.com",
    password: "Cuong#789",
    phone: "0923456789",
    department: "Chất lượng",
    role: "Giám sát",
    status: "active",
    createdAt: "2024-03-10",
  },
  {
    id: "u-4",
    code: "USR004",
    name: "Phạm Minh Đức",
    email: "duc.pham@company.com",
    password: "Duc$4567",
    phone: "0934567890",
    department: "Bảo trì",
    role: "Nhân viên",
    status: "inactive",
    createdAt: "2024-03-25",
  },
  {
    id: "u-5",
    code: "USR005",
    name: "Hoàng Thị Mai",
    email: "mai.hoang@company.com",
    password: "Mai@Admin1",
    phone: "0945678901",
    department: "Sản xuất",
    role: "Admin",
    status: "active",
    createdAt: "2024-04-05",
  },
]

// Password visibility component
function PasswordCell({ password, userId, visiblePasswords, togglePassword }: { 
  password: string
  userId: string
  visiblePasswords: Set<string>
  togglePassword: (id: string) => void 
}) {
  const isVisible = visiblePasswords.has(userId)
  return (
    <div className="flex items-center gap-2">
      <Key className="h-4 w-4 text-muted-foreground" />
      <span className="font-mono text-sm min-w-[90px]">
        {isVisible ? password : "••••••••"}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={(e) => {
          e.stopPropagation()
          togglePassword(userId)
        }}
      >
        {isVisible ? (
          <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
        )}
      </Button>
    </div>
  )
}



const formFields: FormField[] = [
  {
    key: "code",
    label: "Mã nhân viên",
    type: "text",
    placeholder: "VD: USR001",
    required: true,
  },
  {
    key: "name",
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
    label: "Mật khẩu",
    type: "password",
    placeholder: "Nhập mật khẩu",
    required: true,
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
    key: "role",
    label: "Vai trò",
    type: "select",
    required: true,
    options: [
      { value: "Admin", label: "Admin" },
      { value: "Quản lý", label: "Quản lý" },
      { value: "Giám sát", label: "Giám sát" },
      { value: "Nhân viên", label: "Nhân viên" },
    ],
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

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<User | null>(null)
  const [deletingItem, setDeletingItem] = useState<User | null>(null)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())

  const togglePassword = (userId: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev)
      if (newSet.has(userId)) {
        newSet.delete(userId)
      } else {
        newSet.add(userId)
      }
      return newSet
    })
  }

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
              {item.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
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
      render: (item) => (
        <PasswordCell 
          password={item.password} 
          userId={item.id} 
          visiblePasswords={visiblePasswords}
          togglePassword={togglePassword}
        />
      ),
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
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          item.role === 'Admin' 
            ? 'bg-red-100 text-red-700' 
            : item.role === 'Quản lý' 
              ? 'bg-blue-100 text-blue-700'
              : item.role === 'Giám sát'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-gray-100 text-gray-700'
        }`}>
          {item.role}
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

  const handleSubmit = (data: Record<string, unknown>) => {
    if (editingItem) {
      setUsers(prev => prev.map(item =>
        item.id === editingItem.id
          ? { ...item, ...data } as User
          : item
      ))
    } else {
      const newItem: User = {
        id: `u-${Date.now()}`,
        code: String(data.code),
        name: String(data.name),
        email: String(data.email),
        password: String(data.password),
        phone: String(data.phone),
        department: String(data.department),
        role: String(data.role),
        status: data.status as "active" | "inactive",
        createdAt: new Date().toISOString().split('T')[0],
      }
      setUsers(prev => [...prev, newItem])
    }
  }

  const handleConfirmDelete = async () => {
    if (deletingItem) {
      setUsers(prev => prev.filter(item => item.id !== deletingItem.id))
    }
  }

  const handleImportExcel = (file: File) => {
    console.log("Importing file:", file.name)
  }

  const handleExportExcel = () => {
    console.log("Exporting users data to Excel")
  }

  return (
    <AppLayout>
      <SystemLayout
        title="Tạo tài khoản người dùng"
        description="Quản lý tài khoản người dùng trong hệ thống OEE"
        icon={Users}
        iconColor="bg-blue-500/15 text-blue-600"
        totalRecords={users.length}
      >
        <DataTable
          columns={columns}
          data={users}
          searchPlaceholder="Tìm kiếm theo tên, mã hoặc email..."
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onImportExcel={handleImportExcel}
          onExportExcel={handleExportExcel}
          exportFileName="tai_khoan_nguoi_dung"
          displayKey="name"
          secondaryKey="code"
        />
      </SystemLayout>

      <FormDialog<User>
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Tài khoản người dùng"
        description="Nhập thông tin tài khoản người dùng"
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
