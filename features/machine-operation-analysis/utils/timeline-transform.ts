import { clampSeconds, toDateString } from '@/lib/date-utils'
import type { AvailabilityHour } from '@/features/machine-operation-analysis/api/machine-operation-analysis.api'

export type HourlyStatus = 'running' | 'idle' | 'stop' | 'offline'

export interface DayTimelineSegment {
  status: HourlyStatus
  startTime: number // seconds from 00:00
  endTime: number // seconds from 00:00
}

export interface HourlyMachineDayData {
  date: string // YYYY-MM-DD
  segments: DayTimelineSegment[]
  dailyStats: {
    runningTime: number
    stopTime: number
    idleTime: number
    offlineTime: number
  }
}

export function buildHourlyMachineData(
  hourlyAvailability: AvailabilityHour[],
  dayKeys: string[],
): HourlyMachineDayData[] {
  const hourlyMap = new Map<string, { run: number; idle: number; stop: number }>()
  const perDayTotals = new Map<string, { run: number; idle: number; stop: number }>()

  for (const row of hourlyAvailability) {
    const dt = new Date(row.logTime)
    if (Number.isNaN(dt.getTime())) continue
    const day = toDateString(dt)
    const hour = dt.getHours()
    const key = `${day}-${hour}`

    const run = clampSeconds(Number(row.runTime || 0), 3600)
    const idle = clampSeconds(Number(row.idleTime || 0), 3600)
    const stop = clampSeconds(Number(row.stopTime || 0), 3600)

    const existing = hourlyMap.get(key)
    if (!existing) {
      hourlyMap.set(key, { run, idle, stop })
    } else {
      existing.run = clampSeconds(existing.run + run, 3600)
      existing.idle = clampSeconds(existing.idle + idle, 3600)
      existing.stop = clampSeconds(existing.stop + stop, 3600)
    }

    const dayTotal = perDayTotals.get(day)
    if (!dayTotal) {
      perDayTotals.set(day, { run, idle, stop })
    } else {
      dayTotal.run += run
      dayTotal.idle += idle
      dayTotal.stop += stop
    }
  }

  return dayKeys.map((date) => {
    const hourStatuses: HourlyStatus[] = Array.from({ length: 24 }, (_, hour) => {
      const current = hourlyMap.get(`${date}-${hour}`)
      const run = current?.run ?? 0
      const idle = current?.idle ?? 0
      const stop = current?.stop ?? 0
      const offline = clampSeconds(3600 - run - idle - stop, 3600)

      const statusValues: { status: HourlyStatus; value: number }[] = [
        { status: 'running', value: run },
        { status: 'idle', value: idle },
        { status: 'stop', value: stop },
        { status: 'offline', value: offline },
      ]
      statusValues.sort((a, b) => b.value - a.value)
      return statusValues[0].status
    })

    const segments: DayTimelineSegment[] = []
    let currentStatus = hourStatuses[0]
    let segmentStart = 0
    for (let hour = 1; hour <= 24; hour++) {
      const nextStatus = hour < 24 ? hourStatuses[hour] : undefined
      if (nextStatus !== currentStatus) {
        segments.push({
          status: currentStatus,
          startTime: segmentStart * 3600,
          endTime: hour * 3600,
        })
        currentStatus = nextStatus as any
        segmentStart = hour
      }
    }

    const totals = perDayTotals.get(date)
    const runningTime = clampSeconds(Number(totals?.run || 0), 86400)
    const idleTime = clampSeconds(Number(totals?.idle || 0), 86400)
    const stopTime = clampSeconds(Number(totals?.stop || 0), 86400)
    const offlineTime = clampSeconds(86400 - runningTime - idleTime - stopTime, 86400)

    return {
      date,
      segments,
      dailyStats: {
        runningTime,
        stopTime,
        idleTime,
        offlineTime,
      },
    }
  })
}

