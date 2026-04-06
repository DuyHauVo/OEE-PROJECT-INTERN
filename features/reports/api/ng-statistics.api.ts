import apiClient, { ApiResponse } from '@/lib/api/client'

export interface NgStatisticsQuery {
  startDate: string
  endDate: string
  productId?: string
}

export interface NgStatisticsReport {
  totalNG: number
  ngRate: number
  ngTrend: number
  rateTrend: number
  totalOutput: number
  reasonKeys: string[]
  topMachine: {
    name: string
    count: number
    rate: number
  }
  topReason: {
    name: string
    count: number
    percentage: number
  }
  dailyData: { ymd: string; date: string; count: number }[]
  reasonBreakdown: {
    name: string
    count: number
    percentage: number
    color: string
  }[]
  equipmentData: { name: string; count: number }[]
  equipmentReasonData: Record<string, string | number>[]
  paretoData: { reason: string; count: number; percentage: number }[]
  detailTable: {
    rank: number
    reason: string
    equipment: string
    quantity: number
    percentage: number
    cumulative: number
  }[]
}

export const ngStatisticsApi = {
  getNgStatistics: async (
    query: NgStatisticsQuery,
  ): Promise<NgStatisticsReport> => {
    const res = await apiClient.get<
      ApiResponse<NgStatisticsReport> | NgStatisticsReport
    >('/reports/ng-statistics', {
      params: {
        startDate: query.startDate,
        endDate: query.endDate,
        ...(query.productId && query.productId !== 'all'
          ? { productId: query.productId }
          : {}),
      },
    })
    const body: any = (res.data as any)?.data ?? res.data
    return body as NgStatisticsReport
  },
}
