import apiClient from '@/lib/api/client'

export interface DashboardMachine {
  id: string
  code: string
  name: string
  groupNodeId: string | null
  areaName: string
  status: 'running' | 'idle' | 'error'
  runTimeSec: number
  shiftName: string
  jobId: string
  targetQty: number
  actualQty: number
  ngQty: number
  availability: number
  performance: number
  quality: number
  oee: number
  alert?: string
}

export const dashboardApi = {
  getMachines: async (groupNodeId?: string | null): Promise<DashboardMachine[]> => {
    const params: Record<string, string> = {}
    if (groupNodeId) params.groupNodeId = groupNodeId
    const res = await apiClient.get('/dashboard/machines', { params })
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? [])
  },
}
