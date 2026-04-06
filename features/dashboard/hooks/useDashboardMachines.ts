'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/features/dashboard/api/dashboard.api'

export const DASHBOARD_MACHINES_KEY = (groupNodeId?: string | null) =>
  ['dashboard', 'machines', groupNodeId ?? 'all'] as const

export function useDashboardMachines(groupNodeId?: string | null) {
  return useQuery({
    queryKey: DASHBOARD_MACHINES_KEY(groupNodeId),
    queryFn: () => dashboardApi.getMachines(groupNodeId),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    staleTime: 4000,
  })
}
