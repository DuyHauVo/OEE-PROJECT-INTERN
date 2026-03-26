import type { WorkShift } from '@/lib/types'
import { workShifts } from '@/features/mock-data'

export const workShiftsApi = {
  getAll: async (): Promise<WorkShift[]> => workShifts,
}
