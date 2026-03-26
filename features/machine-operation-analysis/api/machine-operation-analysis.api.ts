import apiClient from '@/lib/api/client'

export interface AvailabilityDay {
  id: string
  machineId: string
  logTime: string
  runTime: number
  idleTime: number
  stopTime: number
}

export interface AvailabilityHour {
  id: string
  machineId: string
  logTime: string
  runTime: number
  idleTime: number
  stopTime: number
}

export interface TimelineSegment {
  status: 'Run' | 'Idle' | 'Stop' | 'Offline'
  startTime: string
  endTime: string
  duration: number
}

export interface TimelineDay {
  date: string
  segments: TimelineSegment[]
  runTime: number
  idleTime: number
  stopTime: number
}

export interface TimelineBatchItem {
  machineId: string
  data: TimelineDay[]
  error?: string
}

function normalizeAvailability(item: any): AvailabilityDay {
  return {
    id: item?.id || item?._id || '',
    machineId: item?.machineId || '',
    logTime: item?.logTime || '',
    runTime: Number(item?.runTime || 0),
    idleTime: Number(item?.idleTime || 0),
    stopTime: Number(item?.stopTime || 0),
  }
}

function normalizeTimelineSegment(item: any): TimelineSegment {
  return {
    status: item?.status || 'Offline',
    startTime: item?.startTime || '',
    endTime: item?.endTime || '',
    duration: Number(item?.duration || 0),
  }
}

function normalizeTimelineDay(item: any): TimelineDay {
  return {
    date: item?.date || '',
    segments: Array.isArray(item?.segments) ? item.segments.map(normalizeTimelineSegment) : [],
    runTime: Number(item?.runTime || 0),
    idleTime: Number(item?.idleTime || 0),
    stopTime: Number(item?.stopTime || 0),
  }
}

export const machineOperationAnalysisApi = {
  getAvailabilityByDay: async (
    machineId: string,
    startDate: string,
    endDate: string,
  ): Promise<AvailabilityDay[]> => {
    const res = await apiClient.get(`/machine-operation-analysis/${machineId}/daily`, {
      params: { startDate, endDate },
    })
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeAvailability)
  },

  getAvailabilityByHour: async (
    machineId: string,
    startDate: string,
    endDate: string,
  ): Promise<AvailabilityHour[]> => {
    const res = await apiClient.get(`/machine-operation-analysis/${machineId}/hourly`, {
      params: { startDate, endDate },
    })
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeAvailability)
  },

  getTimeline: async (
    machineId: string,
    startDate: string,
    endDate: string,
  ): Promise<TimelineDay[]> => {
    const res = await apiClient.get(`/machine-operation-analysis/${machineId}/timeline`, {
      params: { startDate, endDate },
    })
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map(normalizeTimelineDay)
  },

  getTimelineBatch: async (
    machineIds: string[],
    startDate: string,
    endDate: string,
  ): Promise<TimelineBatchItem[]> => {
    const res = await apiClient.post(`/machine-operation-analysis/timeline/batch`, {
      machineIds,
      startDate,
      endDate,
    })
    const body = res.data
    const items = Array.isArray(body) ? body : (body?.data ?? [])
    return (items as any[]).map((item) => ({
      machineId: item?.machineId || '',
      data: Array.isArray(item?.data) ? item.data.map(normalizeTimelineDay) : [],
      error: item?.error,
    }))
  },
}

