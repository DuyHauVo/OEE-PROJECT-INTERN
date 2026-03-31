import { useQuery } from '@tanstack/react-query'
import {
  dailyProductionApi,
  DailyProductionReportQuery,
} from '@/features/reports/api/daily-production.api'

export function useDailyProductionReport(
  query: DailyProductionReportQuery,
  opts?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [
      'reports',
      'daily-production',
      query.fromDate ?? null,
      query.toDate ?? null,
      query.keyword ?? null,
      query.jobId ?? null,
      query.productCode ?? null,
      query.assetId ?? null,
      query.status ?? null,
    ],
    queryFn: () => dailyProductionApi.getDailyProduction(query),
    placeholderData: (prev) => prev,
    enabled: opts?.enabled ?? true,
  })
}

