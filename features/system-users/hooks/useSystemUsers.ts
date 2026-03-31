'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  systemUsersApi,
  CreateSystemUserPayload,
  UpdateSystemUserPayload,
} from '@/features/system-users/api/system-users.api'

export const SYSTEM_USERS_QUERY_KEY = ['system-users'] as const

export function useSystemUsersQuery() {
  return useQuery({
    queryKey: SYSTEM_USERS_QUERY_KEY,
    queryFn: () => systemUsersApi.getAll(),
  })
}

export function useCreateSystemUserMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateSystemUserPayload) => systemUsersApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: SYSTEM_USERS_QUERY_KEY }),
  })
}

export function useUpdateSystemUserMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSystemUserPayload }) =>
      systemUsersApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: SYSTEM_USERS_QUERY_KEY }),
  })
}

export function useDeleteSystemUserMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => systemUsersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: SYSTEM_USERS_QUERY_KEY }),
  })
}
