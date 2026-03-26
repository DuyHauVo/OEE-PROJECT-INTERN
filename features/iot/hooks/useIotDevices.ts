'use client'

import { useQuery } from '@tanstack/react-query'
import { iotApi } from '@/features/iot/api/iot.api'

export const IOT_DEVICES_QUERY_KEY = ['iot-devices']

export function useIotDevices() {
  return useQuery({
    queryKey: IOT_DEVICES_QUERY_KEY,
    queryFn: iotApi.getDevices,
  })
}

export function useIotTelemetryKeys(deviceId: string | undefined) {
  return useQuery({
    queryKey: ['iot-telemetry-keys', deviceId],
    queryFn: () => iotApi.getTelemetryKeys(deviceId!),
    enabled: Boolean(deviceId),
  })
}

