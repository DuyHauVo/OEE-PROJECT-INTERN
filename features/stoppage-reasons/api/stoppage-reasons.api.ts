import type { StoppageReason } from '@/lib/types'
import { stoppageReasons } from '@/features/mock-data'

export const stoppageReasonsApi = {
  getAll: async (): Promise<StoppageReason[]> => stoppageReasons,
}
