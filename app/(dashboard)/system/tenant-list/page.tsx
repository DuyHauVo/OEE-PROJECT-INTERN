"use client"

import { useState } from "react"
import { useTenants } from "@/hooks/use-tenants"
import { Search, Plus, Pencil, Trash2, Shield } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { TenantDialog } from "@/components/system/tenant-dialog"

export default function TenantListPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create")
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null)
  const [selectedTenantData, setSelectedTenantData] = useState<any>(null)

  // Using the hook to fetch real data
  const { tenants, isLoading, deleteTenant } = useTenants()

  const handleOpenCreate = () => {
    setDialogMode("create")
    setSelectedTenantId(null)
    setSelectedTenantData(null)
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (id: string, tenant: any) => {
    setDialogMode("edit")
    setSelectedTenantId(id)
    setSelectedTenantData(tenant)
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa Tenant này không? Hành động này không thể hoàn tác.")) {
      try {
        await deleteTenant(id)
      } catch (error) {
        // Lỗi đã được xử lý trong hook bằng toast
      }
    }
  }

  // Filter based on search query
  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.email && t.email.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <AppLayout>
      <SystemLayout
        title="Danh sách Tenant"
        description="Quản lý khách thuê trong hệ thống"
        icon={Shield}
        iconColor="bg-[#8b5cf6]/15 text-[#8b5cf6]"
        totalRecords={filteredTenants.length}
      >
        <div className="space-y-6">
          {/* Custom Header Bar */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ca3af]" />
              <Input
                placeholder="Search tenants..."
                className="pl-10 h-10 bg-[#f3f4f6] border-none rounded-lg text-sm placeholder:text-[#9ca3af]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex-1" />

            <Button 
              className="h-10 px-6 bg-[#6366f1] hover:bg-[#4f46e5] rounded-xl font-medium flex items-center gap-2 shadow-sm transition-colors text-white"
              onClick={handleOpenCreate}
            >
              <Plus className="h-4 w-4" />
              New Tenant
            </Button>
          </div>

          {/* Table Area */}
          <div className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-[#f3f4f6] overflow-hidden p-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] text-[#374151]">
                <thead>
                  <tr className="border-b-2 border-[#f9fafb]">
                    <th className="px-6 py-4 font-semibold text-[#374151]">Name</th>
                    <th className="px-6 py-4 font-semibold text-[#374151]">Code</th>
                    <th className="px-6 py-4 font-semibold text-[#374151]">Email</th>
                    <th className="px-6 py-4 font-semibold text-[#374151]">Phone</th>
                    <th className="px-6 py-4 font-semibold text-[#374151]">Address</th>
                    <th className="px-6 py-4 font-semibold text-[#374151]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f9fafb]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-[#9ca3af]">
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  ) : filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-[#9ca3af]">
                        Không có Tenant nào được tìm thấy.
                      </td>
                    </tr>
                  ) : (
                    filteredTenants.map((tenant, index) => {
                      const rowKey = tenant?.id?.id || tenant?.id || `tenant-${index}`;
                      return (
                      <tr key={rowKey as string} className="hover:bg-[#f9fafb] transition-colors">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-[#8b5cf6] flex items-center justify-center text-white text-xs font-bold shrink-0">
                              {tenant.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-semibold text-[#374151]">{tenant.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-[#9ca3af]">
                          {tenant.code || tenant.additionalInfo?.code || "--"}
                        </td>
                        <td className="px-6 py-3 text-[#6b7280]">
                          {tenant.email || "--"}
                        </td>
                        <td className="px-6 py-3 text-[#6b7280]">
                          {tenant.phone || "--"}
                        </td>
                        <td className="px-6 py-3 text-[#6b7280]">
                          {tenant.address || "--"}
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                             <button 
                                onClick={() => handleOpenEdit(rowKey as string, tenant)}
                                className="p-1.5 text-[#9ca3af] hover:text-[#6366f1] hover:bg-[#6366f1]/10 rounded-md transition-colors border border-[#f3f4f6]"
                             >
                                <Pencil className="h-4 w-4" />
                             </button>
                            <button 
                              onClick={() => handleDelete(rowKey as string)}
                              className="p-1.5 text-[#9ca3af] hover:text-red-500 hover:bg-red-50 rounded-md transition-colors border border-[#f3f4f6]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Footer Area */}
            <div className="px-4 py-3 text-[13px] text-[#9ca3af]">
              {filteredTenants.length} {filteredTenants.length === 1 ? 'tenant' : 'tenants'}
            </div>
          </div>
        </div>

        <TenantDialog 
          isOpen={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          mode={dialogMode}
          tenantId={selectedTenantId}
          initialData={selectedTenantData}
        />
      </SystemLayout>
    </AppLayout>
  )
}
