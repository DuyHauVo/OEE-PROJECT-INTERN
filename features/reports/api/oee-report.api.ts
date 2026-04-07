import apiClient, { ApiResponse } from '@/lib/api/client'

export type OeeAssessment = 'Trung bình' | 'Cần cải thiện' | 'Xuất sắc'

export interface OeeReportQuery {
  startDate: string
  endDate: string
  assetId?: string
  assetIds?: string[]
}

export interface OeeDeviceRow {
  assetId: string
  device: string
  availability: number
  performance: number
  quality: number
  oee: number
  totalHours: number
  downtime: number
  assessment: OeeAssessment
}

export interface OeeDailyTrendPoint {
  ymd: string
  date: string
  oee: number
  availability: number
  performance: number
  quality: number
}

export interface OeeReportSummary {
  oeeAverage: number
  availabilityAverage: number
  performanceAverage: number
  qualityAverage: number
  worstDevice: {
    device: string
    oee: number
    availability: number
    performance: number
  } | null
  oeeTrendVsPrevious: number
  availabilityTrendVsPrevious: number
  performanceTrendVsPrevious: number
  qualityTrendVsPrevious: number
}

export interface OeeReportResponse {
  deviceRows: OeeDeviceRow[]
  dailyTrend: OeeDailyTrendPoint[]
  summary: OeeReportSummary
}

export const oeeReportApi = {
  getOeeReport: async (
    query: OeeReportQuery,
  ): Promise<OeeReportResponse> => {
    const params: Record<string, string> = {
      startDate: query.startDate,
      endDate: query.endDate,
    }
    if (query.assetIds?.length) {
      params.assetIds = query.assetIds.join(',')
    } else if (query.assetId) {
      params.assetId = query.assetId
    }
    const res = await apiClient.get<
      ApiResponse<OeeReportResponse> | OeeReportResponse
    >('/reports/oee-report', { params })
    const body: any = (res.data as any)?.data ?? res.data
    return {
      deviceRows: Array.isArray(body?.deviceRows) ? body.deviceRows : [],
      dailyTrend: Array.isArray(body?.dailyTrend) ? body.dailyTrend : [],
      summary: body?.summary ?? {
        oeeAverage: 0,
        availabilityAverage: 0,
        performanceAverage: 0,
        qualityAverage: 0,
        worstDevice: null,
        oeeTrendVsPrevious: 0,
        availabilityTrendVsPrevious: 0,
        performanceTrendVsPrevious: 0,
        qualityTrendVsPrevious: 0,
      },
    }
  },
}
