import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { tenantUserApi } from "@/lib/api/tenant-user.api"
import { toast } from "sonner"

export const TENANT_USER_QUERY_KEYS = {
  all: ["tenantUsers"] as const,
  list: (tenantId: string, page: number, pageSize: number) =>
    ["tenantUsers", tenantId, page, pageSize] as const,
}

export const useTenantUsers = (tenantId: string | null, page = 0, pageSize = 100) => {
  return useQuery({
    queryKey: TENANT_USER_QUERY_KEYS.list(tenantId ?? "", page, pageSize),
    queryFn: () => {
      if (!tenantId) return Promise.resolve({ data: [], totalElements: 0, totalPages: 0, hasNext: false })
      return tenantUserApi.getTenantUsers(tenantId, page, pageSize)
    },
    enabled: !!tenantId,
  })
}

export const useCreateTenantUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: any) => tenantUserApi.createUser(data),
    onSuccess: () => {
      toast.success("Tạo người dùng thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_USER_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi tạo người dùng")
    },
  })
}

export const useUpdateTenantUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      tenantUserApi.updateUser(id, data),
    onSuccess: () => {
      toast.success("Cập nhật người dùng thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_USER_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi cập nhật người dùng")
    },
  })
}

export const useDeleteTenantUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => tenantUserApi.deleteUser(id),
    onSuccess: () => {
      toast.success("Xóa người dùng thành công")
      queryClient.invalidateQueries({ queryKey: TENANT_USER_QUERY_KEYS.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Lỗi khi xóa người dùng")
    },
  })
}
