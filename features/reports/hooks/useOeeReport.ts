'use client'

import { useQuery } from '@tanstack/react-query'
import {
  oeeReportApi,
  OeeReportQuery,
} from '@/features/reports/api/oee-report.api'

export function useOeeReport(
  params: OeeReportQuery | null,
  opts?: { enabled?: boolean },
) {
  const enabled =
    (opts?.enabled ?? true) && Boolean(params?.startDate && params?.endDate)

  return useQuery({
    queryKey: [
      'reports',
      'oee-report',
      params?.startDate ?? null,
      params?.endDate ?? null,
      params?.assetId ?? null,
      params?.assetIds ?? null,
    ],
    queryFn: () => oeeReportApi.getOeeReport(params!),
    enabled,
    placeholderData: (prev) => prev,
  })
}
