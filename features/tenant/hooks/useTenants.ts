import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { tenantApi, type Tenant } from "@/lib/api/tenant.api"
import { toast } from "sonner"

export const TENANT_QUERY_KEYS = {
  all: ["tenants"] as const,
  list: (page: number, pageSize: number) => ["tenants", page, pageSize] as const,
  detail: (id: string) => ["tenant", id] as const,
}

export const useTenants = (page = 0, pageSize = 100) => {
  return useQuery({
    queryKey: TENANT_QUERY_KEYS.list(page, pageSize),
    queryFn: () => tenantApi.getTenants(page, pageSize),
  })
}

export const useTenant = (id: string) => {
  return useQuery({
    queryKey: TENANT_QUERY_KEYS.detail(id),
    queryFn: () => tenantApi.getTenantById(id),
    enabled: !!id,
  })
}

export const useCreateTenant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Tenant>) => tenantApi.createTenant(data),
    onSuccess: () => {
      toast.success("Tạo Tenant thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi tạo Tenant")
    },
  })
}

export const useUpdateTenant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Tenant> }) =>
      tenantApi.updateTenant(id, data),
    onSuccess: () => {
      toast.success("Cập nhật Tenant thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi cập nhật Tenant")
    },
  })
}

export const useDeleteTenant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => tenantApi.deleteTenant(id),
    onSuccess: () => {
      toast.success("Xóa Tenant thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi xóa Tenant")
    },
  })
}
