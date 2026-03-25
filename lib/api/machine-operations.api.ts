import { apiClient } from './client'

export interface MachineRunningRateData {
  _id: string
  key: string
  deviceName: string
  operationStatusKey: string
  timeline: {
    date: string
    intervals: {
      status: "running" | "stop" | "idle" | "offline" | "Run" | "Stop" | "Idle"
      startTime: string // ISO string
      endTime: string // ISO string
    }[]
  }[]
  summary: {
    machineId: string
    runTime: number
    stopTime: number
    idleTime: number
    availability: number
    performance: number
    quality: number
    oee: number
  }[]
}

export const machineOperationsApi = {
  getRunningRate: (startDate: string, endDate: string) =>
    apiClient
      .get<any>('/machine-operations/running-rate', {
        params: { startDate, endDate },
      })
      .then((res) => res.data.data),
}

export default machineOperationsApi
