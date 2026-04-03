'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { systemSettingsApi, type TestConnectionPayload } from '../api/system-settings.api'

/** Query to get Tenant Settings (DataHub config) */
export function useTenantSettingsQuery() {
  return useQuery({
    queryKey: ['system-settings', 'tenant-settings'],
    queryFn: () => systemSettingsApi.getTenantSettings(),
  })
}

/** Test DataHub connection with inline credentials */
export function useTestThingsboardConnection() {
  return useMutation({
    mutationFn: (payload: TestConnectionPayload) => systemSettingsApi.testConnection(payload),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Kết nối DataHub thành công!')
      } else {
        toast.error(`Kết nối thất bại: ${result.error || 'Unknown error'}`)
      }
    },
    onError: (error: Error) => {
      toast.error(`Lỗi kết nối: ${error.message}`)
    },
  })
}

/** Update DataHub connection */
export function useUpdateThingsboardConnection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: TestConnectionPayload) => systemSettingsApi.updateConnection(payload),
    onSuccess: () => {
      toast.success('Cập nhật cấu hình DataHub thành công!')
      queryClient.invalidateQueries({ queryKey: ['system-settings', 'tenant-settings'] })
    },
    onError: (error: Error) => {
      toast.error(`Lỗi cập nhật: ${error.message}`)
    },
  })
}
