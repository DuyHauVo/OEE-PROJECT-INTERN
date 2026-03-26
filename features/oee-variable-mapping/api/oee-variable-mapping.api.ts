import apiClient from '@/lib/api/client'

/** Matches backend `OEE_METRICS` */
export const OEE_METRICS = {
  MACHINE_STATUS: 'MACHINE_STATUS',
  OUTPUT_COUNTER: 'OUTPUT_COUNTER',
  CURRENT_SPEED: 'CURRENT_SPEED',
  TEMPERATURE: 'TEMPERATURE',
} as const

export type OeeMetric = (typeof OEE_METRICS)[keyof typeof OEE_METRICS]

export interface OeeVariableMapping {
  id: string
  assetId: string
  tbIotDeviceId: string
  telemetryKey: string
  oeeMetric: OeeMetric
  dataType?: string
  unit?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateOeeVariableMappingDto {
  assetId: string
  tbIotDeviceId: string
  telemetryKey: string
  oeeMetric: OeeMetric
  dataType?: string
  unit?: string
}

export interface UpdateOeeVariableMappingDto {
  tbIotDeviceId?: string
  telemetryKey?: string
  dataType?: string
  unit?: string
}

function normalizeMapping(raw: any): OeeVariableMapping {
  return {
    ...raw,
    id: raw.id ?? raw._id,
  }
}

export const oeeVariableMappingApi = {
  create: async (dto: CreateOeeVariableMappingDto): Promise<OeeVariableMapping> => {
    const res = await apiClient.post('/oee-variable-mappings', dto)
    const body = res.data
    const data = body?.data ?? body
    return normalizeMapping(data)
  },

  findByAssetId: async (assetId: string): Promise<OeeVariableMapping[]> => {
    const res = await apiClient.get(`/oee-variable-mappings/asset/${assetId}`)
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeMapping)
  },

  findById: async (id: string): Promise<OeeVariableMapping> => {
    const res = await apiClient.get(`/oee-variable-mappings/${id}`)
    const body = res.data
    const data = body?.data ?? body
    return normalizeMapping(data)
  },

  update: async (
    id: string,
    dto: UpdateOeeVariableMappingDto,
  ): Promise<OeeVariableMapping> => {
    const res = await apiClient.put(`/oee-variable-mappings/${id}`, dto)
    const body = res.data
    const data = body?.data ?? body
    return normalizeMapping(data)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/oee-variable-mappings/${id}`)
  },
}
