import apiClient from '@/lib/api/client'

export type MachineStatus = 'Run' | 'Idle' | 'Stop' | 'Offline'

export interface MachineOperationSnapshot {
  machineStatus: MachineStatus
  runTime: number
  idleTime: number
  stopTime: number
  startCounter: number | null
  outputCounterCurrent: number | null
  cumulativeQuantity: number
  lastUpdatedAt: string
}

export const oeeTelemetryApi = {
  getMachineOperationByAssignment: async (assignmentId: string): Promise<MachineOperationSnapshot> => {
    const res = await apiClient.get(`/oee-telemetry/assignment/${assignmentId}/operation`)
    const body = res.data?.data ?? res.data
    return {
      machineStatus: body?.machineStatus ?? 'Offline',
      runTime: Number(body?.runTime ?? 0),
      idleTime: Number(body?.idleTime ?? 0),
      stopTime: Number(body?.stopTime ?? 0),
      startCounter:
        body?.startCounter === null || body?.startCounter === undefined
          ? null
          : Number(body.startCounter),
      outputCounterCurrent:
        body?.outputCounterCurrent === null || body?.outputCounterCurrent === undefined
          ? null
          : Number(body.outputCounterCurrent),
      cumulativeQuantity: Number(body?.cumulativeQuantity ?? 0),
      lastUpdatedAt: body?.lastUpdatedAt ?? new Date().toISOString(),
    }
  },
}

