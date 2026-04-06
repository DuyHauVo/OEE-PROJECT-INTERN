import apiClient, { ApiResponse } from '@/lib/api/client'

export interface MachineStoppageQuery {
  startDate: string
  endDate: string
  assetId?: string
}

export interface MachineStoppageSummary {
  totalStops: number
  totalDurationMin: number
  avgDurationMin: number
  topDevice: { name: string; count: number; duration: number }
  topReason: { name: string; count: number; duration: number; percentage: number }
  stopsTrend: number
  durationTrend: number
  avgTrend: number
}

export interface MachineStoppageDailyPoint {
  ymd: string
  date: string
  count: number
  duration: number
}

export interface ReasonDistributionItem {
  name: string
  count: number
  value: number
  percentage: number
  color: string
}

export interface DeviceDowntimeRow {
  name: string
  duration: number
  count: number
  percentage: number
  hours: number
}

export interface ParetoRow {
  name: string
  duration: number
  percentage: number
}

export interface StoppageDetailRow {
  rank: number
  reason: string
  device: string
  count: number
  duration: number
  avg: number
}

export interface MachineStoppageReport {
  summary: MachineStoppageSummary
  dailyTrend: MachineStoppageDailyPoint[]
  reasonDistribution: ReasonDistributionItem[]
  deviceDowntime: DeviceDowntimeRow[]
  paretoData: ParetoRow[]
  detailTable: StoppageDetailRow[]
}

const emptySummary: MachineStoppageSummary = {
  totalStops: 0,
  totalDurationMin: 0,
  avgDurationMin: 0,
  topDevice: { name: '-', count: 0, duration: 0 },
  topReason: { name: '-', count: 0, duration: 0, percentage: 0 },
  stopsTrend: 0,
  durationTrend: 0,
  avgTrend: 0,
}

export const stoppageReportApi = {
  getMachineStoppageReport: async (
    query: MachineStoppageQuery,
  ): Promise<MachineStoppageReport> => {
    const res = await apiClient.get<
      ApiResponse<MachineStoppageReport> | MachineStoppageReport
    >('/reports/machine-stoppage', {
      params: {
        startDate: query.startDate,
        endDate: query.endDate,
        ...(query.assetId ? { assetId: query.assetId } : {}),
      },
    })
    const body: any = (res.data as any)?.data ?? res.data
    return {
      summary: { ...emptySummary, ...body?.summary },
      dailyTrend: Array.isArray(body?.dailyTrend) ? body.dailyTrend : [],
      reasonDistribution: Array.isArray(body?.reasonDistribution)
        ? body.reasonDistribution
        : [],
      deviceDowntime: Array.isArray(body?.deviceDowntime)
        ? body.deviceDowntime
        : [],
      paretoData: Array.isArray(body?.paretoData) ? body.paretoData : [],
      detailTable: Array.isArray(body?.detailTable) ? body.detailTable : [],
    }
  },
}
