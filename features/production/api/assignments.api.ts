import apiClient from '@/lib/api/client'
import type { ProductionAssignment } from '@/lib/types'

export interface CreateAssignmentDto {
  jobId?: string
  parentJobId?: string
  assetId: string
  productId: string
  process?: string
  targetQuantity: number
  standardTimeSec?: number
  startDate: string
  endDate: string
  notes?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH'
}

export interface UpdateAssignmentDto extends Partial<CreateAssignmentDto> {}

export interface Assignment {
  id: string
  jobId: string
  parentJobId?: string
  assetId: string
  assetCode: string
  assetName: string
  productId: string
  productCode: string
  productName: string
  process: string
  targetQuantity: number
  actualQuantity: number
  ngQuantity: number
  standardTimeSec: number
  startDate: string
  endDate: string
  notes: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  status: 'DRAFT' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
}

export interface QueryAssignmentsParams {
  search?: string
  assetId?: string
  productId?: string
  status?: Assignment['status']
  startDateFrom?: string
  startDateTo?: string
}

export interface AssignmentConflictResult {
  assetId: string
  hasConflict: boolean
  conflictJobId?: string
  conflictStartDate?: string
  conflictEndDate?: string
  conflictStatus?: 'ASSIGNED' | 'IN_PROGRESS'
}

const normalizeAssignment = (item: any): Assignment => ({
  id: item.id || item._id,
  jobId: item.jobId,
  parentJobId: item.parentJobId || item.jobId,
  assetId: item.assetId,
  assetCode: item.assetCode,
  assetName: item.assetName,
  productId: item.productId,
  productCode: item.productCode,
  productName: item.productName,
  process: item.process || '',
  targetQuantity: Number(item.targetQuantity || 0),
  actualQuantity: Number(item.actualQuantity || 0),
  ngQuantity: Number(item.ngQuantity || 0),
  standardTimeSec: Number(item.standardTimeSec || 0),
  startDate: item.startDate,
  endDate: item.endDate,
  notes: item.notes || '',
  priority: item.priority || 'MEDIUM',
  status: item.status || 'ASSIGNED',
})

export const toProductionAssignment = (item: Assignment): ProductionAssignment => ({
  id: item.id,
  jobId: item.jobId,
  parentJobId: item.parentJobId || item.jobId,
  equipmentId: item.assetId,
  equipmentName: item.assetName,
  productId: item.productId,
  productCode: item.productCode,
  process: item.process,
  targetQuantity: item.targetQuantity,
  standardTime: String(item.standardTimeSec || 0),
  startDate: item.startDate,
  endDate: item.endDate,
  status:
    item.status === 'COMPLETED'
      ? 'completed'
      : item.status === 'IN_PROGRESS'
      ? 'in-progress'
      : 'pending',
  notes: item.notes,
})

export const assignmentsApi = {
  getAll: async (params?: QueryAssignmentsParams): Promise<Assignment[]> => {
    const res = await apiClient.get('/assignments', {
      params:
        params &&
        Object.fromEntries(
          Object.entries(params).filter(
            ([, v]) => v !== undefined && v !== '',
          ),
        ),
    })
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeAssignment)
  },

  create: async (dto: CreateAssignmentDto): Promise<Assignment> => {
    const res = await apiClient.post('/assignments', dto)
    const item = res.data?.data ?? res.data
    return normalizeAssignment(item)
  },

  update: async (id: string, dto: UpdateAssignmentDto): Promise<Assignment> => {
    const res = await apiClient.put(`/assignments/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeAssignment(item)
  },

  updateStatus: async (
    id: string,
    status: 'DRAFT' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
  ): Promise<Assignment> => {
    const res = await apiClient.patch(`/assignments/${id}/status`, { status })
    const item = res.data?.data ?? res.data
    return normalizeAssignment(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/assignments/${id}`)
  },

  checkConflicts: async (dto: {
    assetIds: string[]
    startDate: string
    endDate: string
  }): Promise<AssignmentConflictResult[]> => {
    const res = await apiClient.post('/assignments/conflicts/check', dto)
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map((item: any) => ({
      assetId: item.assetId,
      hasConflict: Boolean(item.hasConflict),
      conflictJobId: item.conflictJobId,
      conflictStartDate: item.conflictStartDate,
      conflictEndDate: item.conflictEndDate,
      conflictStatus: item.conflictStatus,
    }))
  },
}
