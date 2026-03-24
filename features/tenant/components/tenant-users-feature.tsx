"use client"

import { useState, useEffect } from "react"
import { Users, Search, Plus, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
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
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { useTenants } from "@/features/tenant/hooks/useTenants"
import {
  useTenantUsers,
  useCreateTenantUser,
  useUpdateTenantUser,
  useDeleteTenantUser,
} from "@/features/tenant/hooks/useTenantUsers"
import { TbUser } from "@/lib/api/tenant-user.api"

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------
function getUserId(user: TbUser): string {
  return typeof user.id === "string" ? user.id : user.id.id
}

function getDisplayName(user: TbUser): string {
  if (user.firstName || user.lastName) {
    return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()
  }
  return user.name ?? user.email
}

// ----------------------------------------------------------------
// Feature Component
// ----------------------------------------------------------------
export function TenantUsersFeature() {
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
    tenantId: "",
  })

  // React Query hooks (split pattern)
  const { data: tenantsData, isLoading: isTenantsLoading } = useTenants()
  const tenants = tenantsData?.data || []

  const { data: usersData, isLoading: isUsersLoading } = useTenantUsers(selectedTenantId)
  const users = usersData?.data || []

  const createMutation = useCreateTenantUser()
  const updateMutation = useUpdateTenantUser()
  const deleteMutation = useDeleteTenantUser()

  // Auto-select first tenant
  useEffect(() => {
    if (tenants.length > 0 && !selectedTenantId) {
      const firstId = typeof tenants[0].id === "string" ? tenants[0].id : (tenants[0].id as any)?.id
      if (firstId) setSelectedTenantId(firstId)
    }
  }, [tenants, selectedTenantId])

  // Populate form when modal opens
  useEffect(() => {
    if (!isModalOpen) return
    if (modalMode === "edit" && selectedUser) {
      setFormData({
        firstName: selectedUser.firstName ?? "",
        lastName: selectedUser.lastName ?? "",
        email: selectedUser.email ?? "",
        password: "",
        authority: selectedUser.authority ?? "TENANT_ADMIN",
        tenantId: selectedTenantId,
      })
    } else {
      const defaultTenantId = selectedTenantId || (tenants.length > 0
        ? (typeof tenants[0].id === "string" ? tenants[0].id : (tenants[0].id as any).id)
        : "")
      setFormData({ firstName: "", lastName: "", email: "", password: "", authority: "TENANT_ADMIN", tenantId: defaultTenantId })
    }
  }, [isModalOpen, modalMode, selectedUser, selectedTenantId, tenants])

  // Filter users locally
  const filteredUsers = users.filter(u => {
    const name = getDisplayName(u).toLowerCase()
    const email = (u.email ?? "").toLowerCase()
    const q = searchQuery.toLowerCase()
    return name.includes(q) || email.includes(q)
  })

  // ---- Handlers ----
  const openCreate = () => {
    setModalMode("create")
    setSelectedUser(null)
    setIsModalOpen(true)
  }

  const openEdit = (user: TbUser) => {
    setModalMode("edit")
    setSelectedUser(user)
    setIsModalOpen(true)
  }

  const handleDelete = async (user: TbUser) => {
    const name = getDisplayName(user)
    if (!window.confirm(`Xóa người dùng "${name}"?`)) return
    try {
      await deleteMutation.mutateAsync(getUserId(user))
    } catch { /* toast handled */ }
  }

  const handleSave = async () => {
    try {
      const payload: any = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        ownerId: formData.tenantId,
        ownerType: "TENANT",
        authority: formData.authority,
      }
      if (formData.password) payload.password = formData.password

      if (modalMode === "edit" && selectedUser) {
        await updateMutation.mutateAsync({ id: getUserId(selectedUser), data: payload })
      } else {
        await createMutation.mutateAsync(payload)
      }
      setIsModalOpen(false)
    } catch { /* toast handled */ }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <AppLayout>
      <SystemLayout
        title="Người dùng Khách thuê"
        description="Quản lý tài khoản người dùng thuộc từng Khách thuê"
        icon={Users}
        iconColor="bg-[#6366f1]/15 text-[#6366f1]"
        totalRecords={filteredUsers.length}
      >
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ca3af]" />
              <Input
                placeholder="Tìm kiếm người dùng..."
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
                <SelectValue placeholder={isTenantsLoading ? "Đang tải..." : "Chọn tenant"} />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t, i) => {
                  const tId = typeof t.id === "string" ? t.id : (t.id as any)?.id || `t-${i}`
                  return <SelectItem key={tId} value={tId}>{t.name}</SelectItem>
                })}
              </SelectContent>
            </Select>

            <div className="flex-1" />

            <Button
              className="h-10 px-6 bg-[#6366f1] hover:bg-[#4f46e5] rounded-xl font-medium flex items-center gap-2 shadow-sm transition-colors text-white"
              onClick={openCreate}
            >
              <Plus className="h-4 w-4" />
              Thêm Mới
            </Button>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-[#f3f4f6] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] text-[#374151]">
                <thead>
                  <tr className="border-b-2 border-[#f9fafb]">
                    <th className="px-6 py-4 font-semibold">Người dùng</th>
                    <th className="px-6 py-4 font-semibold">Email</th>
                    <th className="px-6 py-4 font-semibold">Quyền hạn</th>
                    <th className="px-6 py-4 font-semibold">Loại</th>
                    <th className="px-6 py-4 font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f9fafb]">
                  {isUsersLoading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-8 w-8 animate-spin text-[#6366f1]" />
                          <span className="text-[#9ca3af]">Đang tải...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center text-[#9ca3af]">
                        {selectedTenantId ? "Không có người dùng nào." : "Hãy chọn một Tenant để xem danh sách."}
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user, i) => {
                      const name = getDisplayName(user)
                      const initials = name.substring(0, 2).toUpperCase()
                      const typeStr = user.customerId ? "CUSTOMER" : "TENANT"
                      return (
                        <tr key={getUserId(user) || i} className="hover:bg-[#f9fafb] transition-colors">
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-[#10b981] flex items-center justify-center text-white text-xs font-bold shrink-0">
                                {initials}
                              </div>
                              <span className="font-semibold text-[#374151]">{name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-[#6b7280]">{user.email}</td>
                          <td className="px-6 py-3">
                            <Badge className={cn(
                              "font-semibold px-3 py-0.5 rounded-full text-[10px] border-none shadow-none",
                              user.authority === "TENANT_ADMIN"
                                ? "bg-[#fffbeb] text-[#d97706]"
                                : "bg-[#ecfdf5] text-[#10b981]"
                            )}>
                              {user.authority}
                            </Badge>
                          </td>
                          <td className="px-6 py-3">
                            <Badge className={cn(
                              "font-semibold px-3 py-0.5 rounded-full text-[10px] border-none shadow-none",
                              typeStr === "TENANT"
                                ? "bg-[#f5f3ff] text-[#8b5cf6]"
                                : "bg-[#e0f2fe] text-[#0ea5e9]"
                            )}>
                              {typeStr}
                            </Badge>
                          </td>
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openEdit(user)}
                                className="p-1.5 text-[#9ca3af] hover:text-[#6366f1] hover:bg-[#6366f1]/10 rounded-md transition-colors border border-[#f3f4f6]"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                              </button>
                              <button
                                onClick={() => handleDelete(user)}
                                disabled={deleteMutation.isPending}
                                className="p-1.5 text-[#9ca3af] hover:text-red-500 hover:bg-red-50 rounded-md transition-colors border border-[#f3f4f6] disabled:opacity-50"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 text-[13px] text-[#9ca3af] border-t border-[#f9fafb]">
              {filteredUsers.length} người dùng
            </div>
          </div>
        </div>

        {/* Create / Edit Dialog */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[550px] p-6 rounded-2xl bg-white border border-[#e5e7eb] shadow-lg">
            <DialogHeader className="mb-6">
              <DialogTitle className="text-xl font-bold text-[#111827]">
                {modalMode === "create" ? "Thêm Người Dùng Mới" : "Chỉnh Sửa Người Dùng"}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6b7280]">
                {modalMode === "create"
                  ? "Điền thông tin để tạo tài khoản người dùng mới cho tenant."
                  : "Cập nhật thông tin tài khoản người dùng."}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">Họ <span className="text-red-500">*</span></label>
                  <Input
                    placeholder="Nguyễn"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="h-10 border-[#e5e7eb] rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">Tên <span className="text-red-500">*</span></label>
                  <Input
                    placeholder="Văn A"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="h-10 border-[#e5e7eb] rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#4b5563]">Email <span className="text-red-500">*</span></label>
                <Input
                  type="email"
                  placeholder="user@example.com"
                  value={formData.email}
                  disabled={modalMode === "edit"}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="h-10 border-[#e5e7eb] rounded-lg disabled:bg-gray-50"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#4b5563]">
                  Mật khẩu {modalMode === "create" && <span className="text-red-500">*</span>}
                </label>
                <Input
                  type="password"
                  placeholder={modalMode === "create" ? "••••••••" : "Để trống nếu không muốn đổi"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="h-10 border-[#e5e7eb] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">Tenant <span className="text-red-500">*</span></label>
                  <Select
                    value={formData.tenantId}
                    onValueChange={(val) => setFormData({ ...formData, tenantId: val })}
                    disabled={modalMode === "edit"}
                  >
                    <SelectTrigger className="h-10 border-[#e5e7eb] rounded-lg disabled:bg-gray-50">
                      <SelectValue placeholder="Chọn tenant..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tenants.map((t, i) => {
                        const tId = typeof t.id === "string" ? t.id : (t.id as any)?.id || `mt-${i}`
                        return <SelectItem key={tId} value={tId}>{t.name}</SelectItem>
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-[#4b5563]">Loại tài khoản</label>
                  <Input value="Tenant Admin" readOnly className="h-10 border-none bg-[#f9fafb] text-[#6b7280] rounded-lg cursor-not-allowed" />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <Button
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="h-10 px-6 font-medium border-[#e5e7eb] text-[#111827] hover:bg-[#f9fafb] rounded-lg"
              >
                Hủy
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="h-10 px-6 font-medium bg-[#6366f1] hover:bg-[#4f46e5] text-white rounded-lg"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {isSaving ? "Đang lưu..." : modalMode === "create" ? "Tạo mới" : "Lưu thay đổi"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </SystemLayout>
    </AppLayout>
  )
}
