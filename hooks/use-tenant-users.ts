import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { tenantUserApi } from "@/lib/api/tenant-user.api"
import { toast } from "sonner"

export function useTenantUsers(tenantId: string | null, page = 0, pageSize = 100) {
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ["tenantUsers", tenantId, page, pageSize],
    queryFn: () => {
      if (!tenantId) return Promise.resolve({ data: [], totalElements: 0, totalPages: 0, hasNext: false });
      return tenantUserApi.getTenantUsers(tenantId, page, pageSize)
    },
    enabled: !!tenantId,
  })

  const createUserMutation = useMutation({
    mutationFn: (data: any) => tenantUserApi.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenantUsers"] })
      toast.success("Tạo người dùng thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi tạo người dùng")
    },
  })

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => tenantUserApi.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenantUsers"] })
      toast.success("Cập nhật người dùng thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi cập nhật")
    },
  })

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => tenantUserApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenantUsers"] })
      toast.success("Xóa người dùng thành công")
    },
    onError: (err: any) => {
      toast.error(err.message || "Lỗi khi xóa người dùng")
    },
  })

  return {
    users: data?.data || [],
    totalElements: data?.totalElements || 0,
    totalPages: data?.totalPages || 0,
    hasNext: data?.hasNext || false,
    isLoading,
    error,
    createUser: createUserMutation.mutateAsync,
    updateUser: updateUserMutation.mutateAsync,
    deleteUser: deleteUserMutation.mutateAsync,
    isCreating: createUserMutation.isPending,
    isUpdating: updateUserMutation.isPending,
    isDeleting: deleteUserMutation.isPending,
  }
}
