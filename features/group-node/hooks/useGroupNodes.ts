'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { groupNodeApi } from '@/features/group-node/api/group-node.api'
import type { CreateGroupNodeDto, UpdateGroupNodeDto } from '@/features/group-node/api/group-node.api'
import type { Asset } from '@/features/asset/api/asset.api'
import type { GroupNode } from '@/features/group-node/api/group-node.api'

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

function buildGroupNodeChildrenMap(groupNodes: GroupNode[]) {
  const map = new Map<string | null, GroupNode[]>()
  for (const node of groupNodes) {
    const parent = node.parentId ?? null
    const list = map.get(parent) ?? []
    list.push(node)
    map.set(parent, list)
  }
  return map
}

function collectDescendantGroupNodeIds(
  rootId: string,
  childrenMap: Map<string | null, GroupNode[]>,
) {
  const result = new Set<string>()
  const queue: string[] = [rootId]
  while (queue.length) {
    const id = queue.shift()!
    if (result.has(id)) continue
    result.add(id)
    const children = childrenMap.get(id) ?? []
    for (const child of children) queue.push(child.id)
  }
  return result
}

export function useFilteredAssetsByGroupNode(
  groupNodeId: string | null | undefined,
  assets: Asset[] | undefined,
) {
  const { data: groupNodes } = useGroupNodes()
  if (!groupNodeId) return assets ?? []
  if (!assets?.length) return []
  if (!groupNodes?.length) return assets.filter((a) => a.groupNodeId === groupNodeId)

  const childrenMap = buildGroupNodeChildrenMap(groupNodes)
  const descendantIds = collectDescendantGroupNodeIds(groupNodeId, childrenMap)
  return assets.filter((a) => a.groupNodeId && descendantIds.has(a.groupNodeId))
}
