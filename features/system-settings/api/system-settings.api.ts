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

export interface TenantSetting {
  id: string
  tenantId: string
  thingsboardUrl: string
  thingsboardUsername: string
  thingsboardPasswordEncrypted?: string
  createdAt: string
  updatedAt: string
}

// --- API ---

export const systemSettingsApi = {
  /** GET /tenant-settings — lấy thông tin cấu hình tenant (DataHub) */
  getTenantSettings: async (): Promise<TenantSetting | null> => {
    const res = await apiClient.get('/tenant-settings')
    return res.data.data
  },

  /** POST /tenant-settings/thingsboard/connection/test — test DataHub connection directly */
  testConnection: async (payload: TestConnectionPayload): Promise<TestConnectionResult> => {
    const res = await apiClient.post('/tenant-settings/thingsboard/connection/test', payload)
    return res.data.data
  },

  /** POST /tenant-settings/thingsboard/connection — update DataHub connection directly */
  updateConnection: async (payload: TestConnectionPayload): Promise<TenantSetting> => {
    const res = await apiClient.post('/tenant-settings/thingsboard/connection', payload)
    return res.data.data
  },
}
