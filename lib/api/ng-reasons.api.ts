/**
 * API helpers cho Master Data: Nguyên nhân NG (NG Reasons)
 */
import apiClient from '@/lib/api/client'
import type { NGReason } from '@/lib/types'

// ---------- NG Reasons ----------
export const getNgReasons = async () => {
  const response = await apiClient.get<NGReason[]>('/ng-reasons')
  return response.data as any as NGReason[]
}

export const createNgReason = async (data: Omit<NGReason, 'id' | '_id'>) => {
  const response = await apiClient.post<NGReason>('/ng-reasons', data)
  return response.data as any as NGReason
}

export const updateNgReason = async (id: string, data: Partial<NGReason>) => {
  const response = await apiClient.put<NGReason>(`/ng-reasons/${id}`, data)
  return response.data as any as NGReason
}

export const deleteNgReason = async (id: string) => {
  const response = await apiClient.delete<{ message: string }>(`/ng-reasons/${id}`)
  return response.data as any as { message: string }
}
