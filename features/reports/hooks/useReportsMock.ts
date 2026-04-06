'use client'

import { useQuery } from '@tanstack/react-query'
import { reportsMockApi } from '@/features/reports/api/reports-mock.api'

export const REPORTS_PRODUCTION_KEY = ['reports-mock', 'production-reports'] as const
export const REPORTS_MACHINE_OEE_KEY = ['reports-mock', 'machine-oee'] as const

export function useProductionReportsMock() {
  return useQuery({
    queryKey: REPORTS_PRODUCTION_KEY,
    queryFn: reportsMockApi.getProductionReports,
  })
}

export function useMachineOEEMock() {
  return useQuery({
    queryKey: REPORTS_MACHINE_OEE_KEY,
    queryFn: reportsMockApi.getMachineOEE,
  })
}
