import apiClient from '@/lib/api/client'
import type { WorkDayOfWeek, WorkSchedule } from '@/lib/types'

export interface CreateWorkScheduleDto {
  code: string
  name: string
  shiftIds: string[]
  workDays: WorkDayOfWeek[]
  effectiveFrom: string
  effectiveTo: string
  description?: string
  status?: 'ACTIVE' | 'INACTIVE'
}

export type UpdateWorkScheduleDto = Partial<CreateWorkScheduleDto>

export function normalizeWorkSchedule(item: any): WorkSchedule {
  const days = Array.isArray(item.workDays) ? item.workDays : []
  return {
    id: String(item.id ?? item._id ?? ''),
    code: String(item.code ?? ''),
    name: String(item.name ?? ''),
    shiftIds: Array.isArray(item.shiftIds) ? item.shiftIds.map(String) : [],
    workDays: days.filter((d: string) =>
      [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ].includes(d),
    ) as WorkDayOfWeek[],
    effectiveFrom: String(item.effectiveFrom ?? ''),
    effectiveTo: String(item.effectiveTo ?? ''),
    description: item.description != null ? String(item.description) : '',
    status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  }
}

export const workSchedulesApi = {
  getAll: async (): Promise<WorkSchedule[]> => {
    const res = await apiClient.get('/work-schedules')
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeWorkSchedule)
  },

  getById: async (id: string): Promise<WorkSchedule> => {
    const res = await apiClient.get(`/work-schedules/${id}`)
    const item = res.data?.data ?? res.data
    return normalizeWorkSchedule(item)
  },

  create: async (dto: CreateWorkScheduleDto): Promise<WorkSchedule> => {
    const res = await apiClient.post('/work-schedules', dto)
    const item = res.data?.data ?? res.data
    return normalizeWorkSchedule(item)
  },

  update: async (id: string, dto: UpdateWorkScheduleDto): Promise<WorkSchedule> => {
    const res = await apiClient.put(`/work-schedules/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeWorkSchedule(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/work-schedules/${id}`)
  },
}
