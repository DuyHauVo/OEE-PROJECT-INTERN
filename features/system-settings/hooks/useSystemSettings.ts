'use client'

import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { systemSettingsApi, type TestConnectionPayload } from '../api/system-settings.api'

/** Test ThingsBoard connection with inline credentials */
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
