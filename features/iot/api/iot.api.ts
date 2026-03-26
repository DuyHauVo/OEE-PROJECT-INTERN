import apiClient from '@/lib/api/client'

export interface IotDevice {
  id: string
  name: string
  label: string
  type: string
  profile: string
  connected?: boolean
  lastActivityTime?: number
}

function normalizeIotDevice(raw: any): IotDevice {
  return {
    ...raw,
    id: raw.id ?? raw._id,
  }
}

export const iotApi = {
  getDevices: async (): Promise<IotDevice[]> => {
    const res = await apiClient.get('/iot/devices')
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeIotDevice)
  },

  getTelemetryKeys: async (deviceId: string): Promise<string[]> => {
    const res = await apiClient.get(`/iot/devices/${deviceId}/telemetry-keys`)
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[])
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => Boolean(item))
  },
}

