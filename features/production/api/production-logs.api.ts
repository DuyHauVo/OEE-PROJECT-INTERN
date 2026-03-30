import apiClient from '@/lib/api/client'

export interface StopRecord {
  reason: string
  category: string
  durationSec: number
  notes?: string
}

export interface NgRecord {
  reason: string
  quantity: number
  notes?: string
}

export interface ProductionLog {
  id: string
  assignmentId: string
  jobId: string
  assetId: string
  assetCode: string
  assetName: string
  productId: string
  productCode: string
  productName: string
  shiftId?: string
  shiftName?: string
  operatorName?: string
  actualStartTime: string
  actualEndTime?: string
  goodQuantity: number
  ngQuantity: number
  stopRecords: StopRecord[]
  ngRecords: NgRecord[]
  status: 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED'
  plannedQuantity: number
  plannedTimeSec: number
  cycleTimeSec: number
  actualRunTimeSec?: number
  totalStopTimeSec?: number
  totalIdleTimeSec?: number
  cumulativeQuantity?: number
  availabilityPct?: number
  performancePct?: number
  qualityPct?: number
  oeePct?: number
  notes?: string
}

export interface StartProductionDto {
  assignmentId: string
  shiftId?: string
  shiftName?: string
  operatorName?: string
}

export interface UpdateProductionLogDto {
  goodQuantity?: number
  ngQuantity?: number
  stopRecords?: StopRecord[]
  ngRecords?: NgRecord[]
  status?: 'IN_PROGRESS' | 'PAUSED'
  notes?: string
}

export interface CompleteProductionLogDto {
  goodQuantity?: number
  ngQuantity?: number
  stopRecords?: StopRecord[]
  ngRecords?: NgRecord[]
  notes?: string
}

const normalizeLog = (item: any): ProductionLog => ({
  id: item.id || item._id,
  assignmentId: item.assignmentId,
  jobId: item.jobId,
  assetId: item.assetId,
  assetCode: item.assetCode,
  assetName: item.assetName,
  productId: item.productId,
  productCode: item.productCode,
  productName: item.productName,
  shiftId: item.shiftId || '',
  shiftName: item.shiftName || '',
  operatorName: item.operatorName || '',
  actualStartTime: item.actualStartTime,
  actualEndTime: item.actualEndTime,
  goodQuantity: Number(item.goodQuantity || 0),
  ngQuantity: Number(item.ngQuantity || 0),
  stopRecords: Array.isArray(item.stopRecords) ? item.stopRecords : [],
  ngRecords: Array.isArray(item.ngRecords) ? item.ngRecords : [],
  status: item.status || 'IN_PROGRESS',
  plannedQuantity: Number(item.plannedQuantity || 0),
  plannedTimeSec: Number(item.plannedTimeSec || 0),
  cycleTimeSec: Number(item.cycleTimeSec || 0),
  actualRunTimeSec: Number(item.actualRunTimeSec || 0),
  totalStopTimeSec: Number(item.totalStopTimeSec || 0),
  totalIdleTimeSec: Number(item.totalIdleTimeSec || 0),
  cumulativeQuantity: Number(item.cumulativeQuantity || 0),
  availabilityPct: Number(item.availabilityPct || 0),
  performancePct: Number(item.performancePct || 0),
  qualityPct: Number(item.qualityPct || 0),
  oeePct: Number(item.oeePct || 0),
  notes: item.notes || '',
})

export const productionLogsApi = {
  start: async (dto: StartProductionDto): Promise<ProductionLog> => {
    const res = await apiClient.post('/production-logs/start', dto)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },

  getAll: async (params?: Record<string, string | undefined>): Promise<ProductionLog[]> => {
    const res = await apiClient.get('/production-logs', { params })
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeLog)
  },

  getById: async (id: string): Promise<ProductionLog> => {
    const res = await apiClient.get(`/production-logs/${id}`)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },

  update: async (id: string, dto: UpdateProductionLogDto): Promise<ProductionLog> => {
    const res = await apiClient.patch(`/production-logs/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },

  complete: async (id: string, dto: CompleteProductionLogDto): Promise<ProductionLog> => {
    const res = await apiClient.patch(`/production-logs/${id}/complete`, dto)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },

  pause: async (id: string): Promise<ProductionLog> => {
    const res = await apiClient.patch(`/production-logs/${id}/pause`)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },

  resume: async (id: string): Promise<ProductionLog> => {
    const res = await apiClient.patch(`/production-logs/${id}/resume`)
    const item = res.data?.data ?? res.data
    return normalizeLog(item)
  },
}
