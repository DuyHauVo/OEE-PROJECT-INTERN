import apiClient from '@/lib/api/client'
import type { StoppageReason } from '@/lib/types'

export const getStoppageReasons = async () => {
  const response = await apiClient.get<StoppageReason[]>('/stoppage-reasons')
  return response.data as any as StoppageReason[]
}

export const createStoppageReason = async (data: Omit<StoppageReason, 'id' | '_id'>) => {
  const response = await apiClient.post<StoppageReason>('/stoppage-reasons', data)
  return response.data as any as StoppageReason
}

export const updateStoppageReason = async (id: string, data: Partial<StoppageReason>) => {
  const response = await apiClient.put<StoppageReason>(`/stoppage-reasons/${id}`, data)
  return response.data as any as StoppageReason
}

export const deleteStoppageReason = async (id: string) => {
  const response = await apiClient.delete<{ message: string }>(`/stoppage-reasons/${id}`)
  return response.data as any as { message: string }
}
