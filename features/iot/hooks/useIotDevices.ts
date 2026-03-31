'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { iotApi } from '@/features/iot/api/iot.api'
import type { CreateIotDeviceDto } from '@/features/iot/api/iot.api'
import { toast } from 'sonner'

export const IOT_DEVICES_QUERY_KEY = ['iot', 'devices']

export function useIotDevices() {
  return useQuery({
    queryKey: IOT_DEVICES_QUERY_KEY,
    queryFn: iotApi.getDevices,
  })
}

export function useCreateIotDevice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateIotDeviceDto) => iotApi.createDevice(dto),
    onSuccess: () => {
      toast.success('Tạo gateway thành công')
      queryClient.invalidateQueries({ queryKey: IOT_DEVICES_QUERY_KEY })
    },
    onError: () => {
      toast.error('Không thể tạo gateway. Vui lòng thử lại.')
    },
  })
}

export function useDeleteIotDevice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => iotApi.deleteDevice(id),
    onSuccess: () => {
      toast.success('Xóa gateway thành công')
      queryClient.invalidateQueries({ queryKey: IOT_DEVICES_QUERY_KEY })
    },
    onError: () => {
      toast.error('Không thể xóa gateway. Vui lòng thử lại.')
    },
  })
}

export function useIotDeviceCredentials(deviceId: string | undefined) {
  return useQuery({
    queryKey: ['iot', 'device-credentials', deviceId],
    queryFn: () => iotApi.getDeviceCredentials(deviceId!),
    enabled: Boolean(deviceId),
  })
}

export function useIotTelemetryKeys(deviceId: string | undefined) {
  return useQuery({
    queryKey: ['iot', 'telemetry-keys', deviceId],
    queryFn: () => iotApi.getTelemetryKeys(deviceId!),
    enabled: Boolean(deviceId),
  })
}
