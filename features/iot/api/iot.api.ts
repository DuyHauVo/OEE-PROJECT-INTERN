import apiClient from '@/lib/api/client'

export interface IotDevice {
  id: string
  name: string
  label: string
  type: string
  profile: string
  connected?: boolean
  lastActivityTime?: number
  createdTime?: number
}

function normalizeIotDevice(raw: any): IotDevice {
  return {
    ...raw,
    id: raw.id ?? raw._id,
  }
}

export interface IotMqttCredentials {
  clientId: string
  username: string
  password?: string
}

export interface CreateIotDeviceDto {
  name: string
  label?: string
}

export interface IotCreateDeviceResult {
  device: IotDevice
  credentials: IotMqttCredentials
}

export const iotApi = {
  getDevices: async (): Promise<IotDevice[]> => {
    const res = await apiClient.get('/iot/devices')
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeIotDevice)
  },

  createDevice: async (dto: CreateIotDeviceDto): Promise<IotCreateDeviceResult> => {
    const res = await apiClient.post('/iot/devices', dto)
    return res.data
  },

  deleteDevice: async (id: string): Promise<void> => {
    await apiClient.delete(`/iot/devices/${id}`)
  },

  getDeviceCredentials: async (id: string): Promise<IotMqttCredentials> => {
    const res = await apiClient.get(`/iot/devices/${id}/credentials`)
    const body = res.data
    return body?.data ?? body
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
