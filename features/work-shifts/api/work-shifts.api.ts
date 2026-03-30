import apiClient from '@/lib/api/client'
import type { BreakTime, WorkShift } from '@/lib/types'

export interface WorkShiftBreakInput {
  from: string
  to: string
}

export interface CreateWorkShiftDto {
  code: string
  name: string
  startTime: string
  endTime: string
  breakTimes?: WorkShiftBreakInput[]
  status?: 'ACTIVE' | 'INACTIVE'
}

export type UpdateWorkShiftDto = Partial<CreateWorkShiftDto>

function normalizeBreaks(raw: any[]): BreakTime[] {
  if (!Array.isArray(raw)) return []
  return raw.map((b, idx) => ({
    id:
      typeof b?.id === 'string' && b.id
        ? b.id
        : `break-${idx}-${String(b?.from ?? '')}-${String(b?.to ?? '')}`,
    from: String(b?.from ?? b?.startTime ?? ''),
    to: String(b?.to ?? b?.endTime ?? ''),
  }))
}

const normalizeWorkShift = (item: any): WorkShift => ({
  id: item.id || item._id,
  code: item.code || item.shiftCode || '',
  name: item.name || item.shiftName || '',
  startTime: item.startTime || '',
  endTime: item.endTime || '',
  breakTimes: normalizeBreaks(item.breakTimes ?? item.breakTime ?? []),
  status: item.status === 'INACTIVE' ? 'inactive' : 'active',
})

export const workShiftsApi = {
  getAll: async (): Promise<WorkShift[]> => {
    const res = await apiClient.get('/work-shifts')
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeWorkShift)
  },

  getById: async (id: string): Promise<WorkShift> => {
    const res = await apiClient.get(`/work-shifts/${id}`)
    const item = res.data?.data ?? res.data
    return normalizeWorkShift(item)
  },

  create: async (dto: CreateWorkShiftDto): Promise<WorkShift> => {
    const res = await apiClient.post('/work-shifts', dto)
    const item = res.data?.data ?? res.data
    return normalizeWorkShift(item)
  },

  update: async (id: string, dto: UpdateWorkShiftDto): Promise<WorkShift> => {
    const res = await apiClient.put(`/work-shifts/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeWorkShift(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/work-shifts/${id}`)
  },
}
