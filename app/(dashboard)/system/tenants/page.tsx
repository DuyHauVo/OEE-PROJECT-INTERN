"use client"

import { useState, useEffect } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { DataTable, type Column } from "@/components/shared/data-table"
import { Users, Search, Plus } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useTenants } from "@/hooks/use-tenants"
import { useTenantUsers } from "@/hooks/use-tenant-users"
import { TbUser } from "@/lib/api/tenant-user.api"
import { toast } from "sonner"

export default function TenantManagementPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTenantId, setSelectedTenantId] = useState<string>("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<"create" | "edit">("create")
  const [selectedUser, setSelectedUser] = useState<TbUser | null>(null)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    authority: "TENANT_ADMIN",
    tenantId: ""
  })

  const { tenants, isLoading: isTenantsLoading } = useTenants()
  const { 
    users, 
    isLoading: isUsersLoading, 
    createUser, 
    isCreating,
    updateUser,
    isUpdating,
    deleteUser,
    isDeleting
  } = useTenantUsers(selectedTenantId)

  // Auto-select the first tenant when loaded
  useEffect(() => {
    if (tenants.length > 0 && !selectedTenantId) {
      const firstId = typeof tenants[0].id === 'string' ? tenants[0].id : tenants[0].id?.id;
      if (firstId) setSelectedTenantId(firstId);
    }
  }, [tenants, selectedTenantId])

  // Reset/Populate form when modal opens
  useEffect(() => {
    if (isModalOpen) {
      if (modalMode === "edit" && selectedUser) {
        setFormData({
          firstName: selectedUser.firstName || "",
          lastName: selectedUser.lastName || "",
          email: selectedUser.email || "",
          password: "", // Don't pre-fill password for security
          authority: selectedUser.authority || "TENANT_ADMIN",
          tenantId: selectedTenantId
        })
      } else {
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          password: "",
          authority: "TENANT_ADMIN",
          tenantId: selectedTenantId || (tenants.length > 0 ? (typeof tenants[0].id === 'string' ? tenants[0].id : tenants[0].id.id) : "")
        })
      }
    }
  }, [isModalOpen, modalMode, selectedUser, selectedTenantId, tenants])

  const handleSave = async () => {
    try {
      const payload: any = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        ownerId: formData.tenantId,
        ownerType: "TENANT",
        authority: formData.authority
      }
      
      if (formData.password) {
        payload.password = formData.password
      }

      if (modalMode === "edit" && selectedUser) {
        const userId = typeof selectedUser.id === 'string' ? selectedUser.id : selectedUser.id.id
        await updateUser({ id: userId, data: payload })
      } else {
        await createUser(payload)
      }
      
      setIsModalOpen(false)
    } catch (error) {
      // toast is handled in the hook
    }
  }

  const handleEdit = (user: TbUser) => {
    setModalMode("edit")
    setSelectedUser(user)
    setIsModalOpen(true)
  }

  const handleDelete = async (user: TbUser) => {
    const userId = typeof user.id === 'string' ? user.id : user.id.id
    const userName = user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : user.email
    
    if (window.confirm(`Bạn có chắc chắn muốn xóa người dùng "${userName}" không?`)) {
      try {
        await deleteUser(userId)
      } catch (error) {
        // toast handles it
      }
    }
  }

  // Filter based on search query
  const filteredUsers = users.filter(u => 
    (u.name && u.name.toLowerCase().includes(searchQuery.toLowerCase())) || 
    (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (u.firstName && u.firstName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (u.lastName && u.lastName.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const columns: Column<TbUser>[] = [
    {
      key: "name",
      header: "User",
      render: (item) => {
        const displayName = item.firstName || item.lastName 
          ? `${item.firstName || ''} ${item.lastName || ''}`.trim() 
          : item.name || item.email;
        const shortName = displayName.substring(0, 2).toUpperCase();
        
        return (
        <div className="flex items-center gap-3 py-1">
          <div className={cn(
            "h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold",
            "bg-[#10b981]" // default Emerald color to match design
          )}>
            {shortName}
          </div>
          <span className="font-semibold text-[#374151]">{displayName}</span>
        </div>
      )},
    },
    {
      key: "email",
      header: "Email",
      render: (item) => (
        <span className="text-[#6b7280]">{item.email}</span>
      ),
    },
    {
      key: "authority",
      header: "Authority",
      render: (item) => (
        <Badge 
          className={cn(
            "font-semibold px-3 py-0.5 rounded-full text-[10px] border-none shadow-none",
            item.authority === "TENANT_ADMIN" 
              ? "bg-[#fffbeb] text-[#d97706]" // Amber
              : "bg-[#ecfdf5] text-[#10b981]" // Emerald
          )}
        >
          {item.authority}
        </Badge>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (item) => {
        const typeStr = item.customerId ? "CUSTOMER" : "TENANT";
        return (
        <Badge 
          className={cn(
            "font-semibold px-3 py-0.5 rounded-full text-[10px] border-none shadow-none",
            typeStr === "TENANT" 
              ? "bg-[#f5f3ff] text-[#8b5cf6]" // Violet
              : "bg-[#e0f2fe] text-[#0ea5e9]" // Sky
          )}
        >
          {typeStr}
        </Badge>
        )
      },
    },
  ]

  const tableData = filteredUsers.map(u => ({
    ...u,
    id: typeof u.id === 'string' ? u.id : u.id?.id
  }))


  return (
    <AppLayout>
      <SystemLayout
        title="Quản lý Tenant"
        description="Quản lý khách thuê và người dùng trong hệ thống"
        icon={Users}
        iconColor="bg-[#6366f1]/15 text-[#6366f1]"
        totalRecords={filteredUsers.length}
      >
        <div className="space-y-6">
          {/* Custom Header Bar based on image */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ca3af]" />
              <Input
                placeholder="Search users..."
                className="pl-10 h-10 bg-[#f3f4f6] border-none rounded-lg text-sm placeholder:text-[#9ca3af]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <Select 
               value={selectedTenantId || undefined} 
               onValueChange={setSelectedTenantId}
               disabled={isTenantsLoading || tenants.length === 0}
            >
              <SelectTrigger className="w-[200px] h-10 bg-[#f3f4f6] border-none rounded-lg text-sm font-medium">
                <SelectValue placeholder={isTenantsLoading ? "Đang tải..." : "Select tenant"} />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t, index) => {
                  const tId = typeof t.id === 'string' ? t.id : t.id?.id || `tenant-${index}`;
                  return (
                    <SelectItem key={String(tId)} value={String(tId)}>{t.name}</SelectItem>
                  )
                })}
              </SelectContent>
            </Select>

            <div className="flex-1" />

            <Button 
              className="h-10 px-6 bg-[#6366f1] hover:bg-[#4f46e5] rounded-xl font-medium flex items-center gap-2 shadow-sm transition-colors text-white"
              onClick={() => {
                setModalMode("create")
                setSelectedUser(null)
                setIsModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Thêm Mới
            </Button>
          </div>

          {/* Table Area */}
          <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-[#f3f4f6] overflow-hidden p-2">
            <DataTable
              columns={columns as any}
              data={tableData}
              showImportExport={false}
              hideToolbar={true}
              onAdd={() => {}}
              onEdit={handleEdit as any}
              onDelete={handleDelete as any}
            />
          </div>
          
          <div className="px-4 text-[13px] text-[#9ca3af]">
            {filteredUsers.length} users
          </div>
        </div>

        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[550px] p-6 rounded-2xl bg-white border border-[#e5e7eb] shadow-lg">
            <DialogHeader className="mb-6">
              <DialogTitle className="text-xl font-bold text-[#111827]">
                {modalMode === "create" ? "Create New User" : "Edit User"}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6b7280]">
                {modalMode === "create" 
                  ? "Điền thông tin bên dưới để tạo tài khoản người dùng mới cho tenant."
                  : "Cập nhật thông tin tài khoản người dùng."}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <Input 
                    placeholder="John" 
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="h-10 border-[#e5e7eb] rounded-lg focus-visible:ring-2 focus-visible:ring-[#8b5cf6]/30 focus-visible:border-[#8b5cf6]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <Input 
                    placeholder="Doe" 
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="h-10 border-[#e5e7eb] rounded-lg focus-visible:ring-2 focus-visible:ring-[#8b5cf6]/30 focus-visible:border-[#8b5cf6]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#4b5563]">
                  Email <span className="text-red-500">*</span>
                </label>
                <Input 
                  type="email"
                  placeholder="john@example.com" 
                  value={formData.email}
                  disabled={modalMode === "edit"} // Email usually shouldn't change in TB
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="h-10 border-[#e5e7eb] rounded-lg focus-visible:ring-2 focus-visible:ring-[#8b5cf6]/30 focus-visible:border-[#8b5cf6] disabled:bg-gray-50 cursor-not-allowed"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#4b5563]">
                  Password {modalMode === "create" && <span className="text-red-500">*</span>}
                </label>
                <Input 
                  type="password"
                  placeholder={modalMode === "create" ? "••••••••" : "Để trống nếu không muốn đổi"} 
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="h-10 border-[#e5e7eb] rounded-lg focus-visible:ring-2 focus-visible:ring-[#8b5cf6]/30 focus-visible:border-[#8b5cf6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">
                    Owner Type <span className="text-red-500">*</span>
                  </label>
                  <Input 
                    value="Tenant (Admin User)" 
                    readOnly
                    className="h-10 border-none bg-[#f9fafb] text-[#6b7280] rounded-lg cursor-not-allowed"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">
                    Tenant <span className="text-red-500">*</span>
                  </label>
                  <Select 
                    value={formData.tenantId} 
                    onValueChange={(val) => setFormData({ ...formData, tenantId: val })}
                    disabled={modalMode === "edit"}
                  >
                    <SelectTrigger className="h-10 border-[#e5e7eb] rounded-lg text-[#374151] focus:ring-2 focus:ring-[#8b5cf6]/30 focus:border-[#8b5cf6] disabled:bg-gray-50 cursor-not-allowed">
                      <SelectValue placeholder="Select a tenant..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tenants.map((t, index) => {
                         const tId = typeof t.id === 'string' ? t.id : t.id?.id || `modal-tenant-${index}`;
                         return (
                           <SelectItem key={String(tId)} value={String(tId)}>{t.name}</SelectItem>
                         )
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <Button 
                variant="outline" 
                onClick={() => setIsModalOpen(false)}
                className="h-10 px-6 font-medium border-[#e5e7eb] text-[#111827] hover:bg-[#f9fafb] rounded-lg shadow-sm"
              >
                Cancel
              </Button>
              <Button 
                className="h-10 px-6 font-medium bg-[#6366f1] hover:bg-[#4f46e5] text-white rounded-lg shadow-sm"
                onClick={handleSave}
                disabled={isCreating || isUpdating}
              >
                {isCreating || isUpdating ? "Saving..." : modalMode === "create" ? "Create" : "Save Changes"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </SystemLayout>

      <style jsx global>{`
        /* Custom overrides to match the image precisely */
        .bg-white th {
          background: transparent !important;
          color: #374151 !important;
          font-weight: 600 !important;
          font-size: 13px !important;
          border-bottom: 2px solid #f9fafb !important;
          padding: 16px 24px !important;
        }
        .bg-white td {
          padding: 12px 24px !important;
          border-bottom: 1px solid #f9fafb !important;
        }
        .bg-white tr:last-child td {
          border-bottom: none !important;
        }
        .bg-white tr:hover {
          background-color: #f9fafb !important;
        }
      `}</style>
    </AppLayout>
  )
}

