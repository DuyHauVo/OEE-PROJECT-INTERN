import type { WorkSchedule } from '@/lib/types'
import { workSchedules } from '@/features/mock-data'

export const workSchedulesApi = {
  getAll: async (): Promise<WorkSchedule[]> => workSchedules,
}
