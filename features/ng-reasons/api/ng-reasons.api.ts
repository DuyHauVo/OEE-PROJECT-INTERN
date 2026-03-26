import type { NGReason } from '@/lib/types'
import { ngReasons } from '@/features/mock-data'

export const ngReasonsApi = {
  getAll: async (): Promise<NGReason[]> => ngReasons,
}
