'use client'

import { useQuery } from '@tanstack/react-query'
import { systemUsersApi } from '@/features/system-users/api/system-users.api'

export const SYSTEM_USERS_QUERY_KEY = ['system-users'] as const

export function useSystemUsers() {
  return useQuery({
    queryKey: SYSTEM_USERS_QUERY_KEY,
    queryFn: systemUsersApi.getAll,
  })
}
