'use client'

import { useCallback, useMemo } from 'react'
import { useAuthStore } from '@/features/auth/store/authStore'

export function usePermissions() {
  const user = useAuthStore((s) => s.user)
  const isAdmin =
    user?.authority === 'TENANT_ADMIN' || user?.authority === 'SYS_ADMIN'
  const permissions = user?.permissions ?? []

  const hasPermission = useCallback(
    (id: string) => isAdmin || permissions.includes(id),
    [isAdmin, permissions],
  )

  return useMemo(
    () => ({
      hasPermission,
      isAdmin,
      permissions,
    }),
    [hasPermission, isAdmin, permissions],
  )
}
