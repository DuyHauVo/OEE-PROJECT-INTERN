import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { tenantApi, type Tenant } from "@/lib/api/tenant.api"
import { toast } from "sonner"

export function useTenants(page = 0, pageSize = 100) {
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ["tenants", page, pageSize],
    queryFn: () => tenantApi.getTenants(page, pageSize),
  })

  const createTenantMutation = useMutation({
    mutationFn: (data: Partial<Tenant>) => tenantApi.createTenant(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenants"] })
      toast.success("Tạo Tenant thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi tạo Tenant")
    },
  })

  const updateTenantMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => tenantApi.updateTenant(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenants"] })
      toast.success("Cập nhật Tenant thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi cập nhật")
    },
  })

  const deleteTenantMutation = useMutation({
    mutationFn: (id: string) => tenantApi.deleteTenant(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenants"] })
      toast.success("Xóa Tenant thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi xóa Tenant")
    },
  })

  return {
    tenants: data?.data || [],
    totalElements: data?.totalElements || 0,
    totalPages: data?.totalPages || 0,
    hasNext: data?.hasNext || false,
    isLoading,
    error,
    createTenant: createTenantMutation.mutateAsync,
    updateTenant: updateTenantMutation.mutateAsync,
    deleteTenant: deleteTenantMutation.mutateAsync,
    isCreating: createTenantMutation.isPending,
    isUpdating: updateTenantMutation.isPending,
    isDeleting: deleteTenantMutation.isPending,
  }
}
export function useTenant(id: string) {
  return useQuery({
    queryKey: ["tenant", id],
    queryFn: () => tenantApi.getTenantById(id),
    enabled: !!id,
  })
}
