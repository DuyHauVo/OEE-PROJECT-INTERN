import apiClient, { ApiResponse } from '@/lib/api/client'

export type DailyProductionStatus = 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED'

export interface DailyProductionReportQuery {
  fromDate?: string
  toDate?: string
  keyword?: string
  jobId?: string
  productCode?: string
  assetId?: string
  status?: DailyProductionStatus
  page?: number
  pageSize?: number
}

export interface DailyProductionReportItem {
  id: string
  assignmentId: string
  jobId: string
  assetId: string
  assetName: string
  productCode: string
  process: string
  plannedQuantity: number
  actualQty: number
  ngQty: number
  startTime: string
  endTime: string
  runTimeSec: number
  idleTimeSec: number
  stopTimeSec: number
  oeePct: number
  performancePct: number
  qualityPct: number
  availabilityPct: number
  status: DailyProductionStatus
}

export interface DailyProductionReportResponse {
  items: DailyProductionReportItem[]
  total: number
}

export const dailyProductionApi = {
  getDailyProduction: async (
    query: DailyProductionReportQuery,
  ): Promise<DailyProductionReportResponse> => {
    const res = await apiClient.get<
      ApiResponse<DailyProductionReportResponse> | DailyProductionReportResponse
    >('/reports/daily-production', {
      params:
        query &&
        Object.fromEntries(
          Object.entries(query).filter(([, v]) => v !== undefined && v !== ''),
        ),
    })
    const body: any = (res.data as any)?.data ?? res.data
    return {
      items: Array.isArray(body?.items) ? body.items : [],
      total: Number(body?.total ?? 0),
    }
  },
}

