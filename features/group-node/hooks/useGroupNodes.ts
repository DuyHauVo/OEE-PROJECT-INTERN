'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { groupNodeApi } from '@/lib/api/group-node.api'
import type { CreateGroupNodeDto, UpdateGroupNodeDto } from '@/lib/api/group-node.api'

export const GROUP_NODE_QUERY_KEY = ['group-nodes']

export function useGroupNodes() {
  return useQuery({
    queryKey: GROUP_NODE_QUERY_KEY,
    queryFn: groupNodeApi.getAll,
  })
}

export function useCreateGroupNode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateGroupNodeDto) => groupNodeApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUP_NODE_QUERY_KEY })
      toast.success('Thêm khu vực thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi thêm khu vực')
    },
  })
}

export function useUpdateGroupNode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateGroupNodeDto }) =>
      groupNodeApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUP_NODE_QUERY_KEY })
      toast.success('Cập nhật thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật')
    },
  })
}

export function useDeleteGroupNode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => groupNodeApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUP_NODE_QUERY_KEY })
      toast.success('Xóa khu vực thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa')
    },
  })
}
