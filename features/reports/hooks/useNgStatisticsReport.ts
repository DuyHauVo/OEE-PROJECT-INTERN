'use client'

import { useQuery } from '@tanstack/react-query'
import {
  ngStatisticsApi,
  NgStatisticsQuery,
} from '@/features/reports/api/ng-statistics.api'

export function useNgStatisticsReport(
  params: NgStatisticsQuery | null,
  opts?: { enabled?: boolean },
) {
  const enabled =
    (opts?.enabled ?? true) &&
    Boolean(params?.startDate && params?.endDate)

  return useQuery({
    queryKey: [
      'reports',
      'ng-statistics',
      params?.startDate ?? null,
      params?.endDate ?? null,
      params?.productId ?? null,
    ],
    queryFn: () => ngStatisticsApi.getNgStatistics(params!),
    enabled,
    placeholderData: (prev) => prev,
  })
}
