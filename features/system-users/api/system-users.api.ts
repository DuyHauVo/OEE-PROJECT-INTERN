import type { SystemUser } from '@/features/system-users/types'
import { mockSystemUsers } from '@/features/system-users/mock'

export const systemUsersApi = {
  getAll: async (): Promise<SystemUser[]> => mockSystemUsers,
}
