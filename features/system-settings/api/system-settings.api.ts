import apiClient from '@/lib/api/client'

// --- Interfaces ---

export interface TestConnectionPayload {
  thingsboardUrl: string
  thingsboardUsername: string
  thingsboardPassword: string
}

export interface TestConnectionResult {
  success: boolean
  message?: string
  error?: string
}

// --- API ---

export const systemSettingsApi = {
  /** POST /tenant-settings/thingsboard/connection/test — test ThingsBoard connection directly */
  testConnection: async (payload: TestConnectionPayload): Promise<TestConnectionResult> => {
    const res = await apiClient.post('/tenant-settings/thingsboard/connection/test', payload)
    return res.data.data
  },
}
