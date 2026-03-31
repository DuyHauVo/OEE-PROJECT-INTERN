'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  systemRolesApi,
  CreateRolePayload,
  UpdateRolePayload,
} from '@/features/system-roles/api/roles.api'

export const SYSTEM_ROLES_QUERY_KEY = ['system-roles'] as const

export function useSystemRolesQuery() {
  return useQuery({
    queryKey: SYSTEM_ROLES_QUERY_KEY,
    queryFn: () => systemRolesApi.getAll(),
  })
}

export function useCreateRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateRolePayload) => systemRolesApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: SYSTEM_ROLES_QUERY_KEY }),
  })
}

export function useUpdateRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRolePayload }) =>
      systemRolesApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SYSTEM_ROLES_QUERY_KEY })
      qc.invalidateQueries({ queryKey: ['system-users'] })
    },
  })
}

export function useDeleteRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => systemRolesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SYSTEM_ROLES_QUERY_KEY })
      qc.invalidateQueries({ queryKey: ['system-users'] })
    },
  })
}
