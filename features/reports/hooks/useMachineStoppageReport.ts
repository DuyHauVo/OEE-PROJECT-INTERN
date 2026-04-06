'use client'

import { useQuery } from '@tanstack/react-query'
import {
  stoppageReportApi,
  MachineStoppageQuery,
} from '@/features/reports/api/stoppage-report.api'

export function useMachineStoppageReport(
  params: MachineStoppageQuery | null,
  opts?: { enabled?: boolean },
) {
  const enabled =
    (opts?.enabled ?? true) && Boolean(params?.startDate && params?.endDate)

  return useQuery({
    queryKey: [
      'reports',
      'machine-stoppage',
      params?.startDate ?? null,
      params?.endDate ?? null,
      params?.assetId ?? null,
    ],
    queryFn: () => stoppageReportApi.getMachineStoppageReport(params!),
    enabled,
    placeholderData: (prev) => prev,
  })
}
