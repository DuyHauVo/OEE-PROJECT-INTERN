// Machine operational data with hourly granularity for 30 days
export interface MachineOperationalData {
  machineId: string
  area: "P" | "T" | "H" | "M"
  date: string
  segments: {
    status: "running" | "stop" | "idle" | "offline"
    startTime: number // seconds from 00:00
    endTime: number // seconds from 00:00
    duration: number // seconds (endTime - startTime)
  }[]
  dailyStats: {
    runningTime: number // seconds
    stopTime: number
    idleTime: number
    offlineTime: number
  }
}

function generateMachineData(
  machineId: string,
  date: string,
  variability: number = 0.3
): MachineOperationalData {
  const area = machineId.charAt(0) as "P" | "T" | "H" | "M"
  const segments: MachineOperationalData["segments"] = []
  let currentTime = 0
  const TOTAL_SECONDS = 86400 // 24 hours

  // Generate realistic operational patterns
  const basePattern = {
    P: { runRatio: 0.75, stopRatio: 0.1, idleRatio: 0.1, offlineRatio: 0.05 },
    T: { runRatio: 0.7, stopRatio: 0.15, idleRatio: 0.1, offlineRatio: 0.05 },
    H: { runRatio: 0.72, stopRatio: 0.12, idleRatio: 0.11, offlineRatio: 0.05 },
    M: { runRatio: 0.82, stopRatio: 0.05, idleRatio: 0.08, offlineRatio: 0.05 },
  }

  const pattern = basePattern[area]
  const statuses: ("running" | "stop" | "idle" | "offline")[] = [
    "running",
    "stop",
    "idle",
    "offline",
  ]
  const ratios = [pattern.runRatio, pattern.stopRatio, pattern.idleRatio, pattern.offlineRatio]

  while (currentTime < TOTAL_SECONDS) {
    // Choose status based on probability distribution
    const rand = Math.random()
    let cumulativeRatio = 0
    let selectedStatus: "running" | "stop" | "idle" | "offline" = "running"

    for (let i = 0; i < ratios.length; i++) {
      cumulativeRatio += ratios[i]
      if (rand < cumulativeRatio) {
        selectedStatus = statuses[i] as "running" | "stop" | "idle" | "offline"
        break
      }
    }

    // Duration varies by status
    let baseDuration = 1800 // 30 minutes default
    const durationVariation = baseDuration * variability

    if (selectedStatus === "running") {
      baseDuration = 1800 + Math.random() * 3600 // 30min to 90min
    } else if (selectedStatus === "stop") {
      baseDuration = 600 + Math.random() * 1800 // 10min to 40min
    } else if (selectedStatus === "idle") {
      baseDuration = 900 + Math.random() * 1800 // 15min to 45min
    } else {
      baseDuration = 3600 + Math.random() * 3600 // 1h to 2h
    }

    const endTime = Math.min(currentTime + baseDuration, TOTAL_SECONDS)

    segments.push({
      status: selectedStatus,
      startTime: currentTime,
      endTime: endTime,
      duration: endTime - currentTime,
    })

    currentTime = endTime
  }

  // Calculate daily stats
  const dailyStats = {
    runningTime: 0,
    stopTime: 0,
    idleTime: 0,
    offlineTime: 0,
  }

  segments.forEach((segment) => {
    const duration = segment.endTime - segment.startTime
    dailyStats[`${segment.status}Time` as keyof typeof dailyStats] += duration
  })

  return {
    machineId,
    area,
    date,
    segments,
    dailyStats,
  }
}

// Generate 30 days of data for all machines
function generateMonthData() {
  const machines = ["P1", "P2", "P3", "P4", "P5", "P6", "T1", "T2", "T3", "T4", "H1", "H2", "H3", "M1", "M2", "M3"]
  const data: { [key: string]: MachineOperationalData[] } = {}

  const today = new Date("2026-03-17")

  machines.forEach((machineId) => {
    data[machineId] = []

    for (let i = 0; i < 30; i++) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split("T")[0]

      const machineData = generateMachineData(machineId, dateStr, 0.25 + Math.random() * 0.1)
      data[machineId].push(machineData)
    }
  })

  return data
}

export const mockMachineOperationalData = generateMonthData()

// Legacy data format for compatibility
export const mockMachineData = [
  // Area P (Milling)
  {
    machineId: "P1",
    runningTime: 68400, // 19 hours
    stopTime: 3600, // 1 hour
    idleTime: 5400, // 1.5 hours
    offlineTime: 7200, // 2 hours
  },
  {
    machineId: "P2",
    runningTime: 64800, // 18 hours
    stopTime: 7200, // 2 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 7200, // 2 hours
  },
  {
    machineId: "P3",
    runningTime: 72000, // 20 hours
    stopTime: 3600, // 1 hour
    idleTime: 3600, // 1 hour
    offlineTime: 5400, // 1.5 hours
  },
  {
    machineId: "P4",
    runningTime: 59400, // 16.5 hours
    stopTime: 14400, // 4 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5400, // 1.5 hours
  },
  {
    machineId: "P5",
    runningTime: 70200, // 19.5 hours
    stopTime: 5400, // 1.5 hours
    idleTime: 3600, // 1 hour
    offlineTime: 5400, // 1.5 hours
  },
  {
    machineId: "P6",
    runningTime: 68400, // 19 hours
    stopTime: 5400, // 1.5 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5400, // 1.5 hours
  },

  // Zone T (Lathe)
  {
    machineId: "T1",
    runningTime: 61200, // 17 hours
    stopTime: 10800, // 3 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 7200, // 2 hours
  },
  {
    machineId: "T2",
    runningTime: 54000, // 15 hours
    stopTime: 14400, // 4 hours
    idleTime: 7200, // 2 hours
    offlineTime: 8400, // 2.33 hours
  },
  {
    machineId: "T3",
    runningTime: 66600, // 18.5 hours
    stopTime: 7200, // 2 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5400, // 1.5 hours
  },
  {
    machineId: "T4",
    runningTime: 57600, // 16 hours
    stopTime: 12600, // 3.5 hours
    idleTime: 7200, // 2 hours
    offlineTime: 6000, // 1.67 hours
  },

  // Zone H (Welding)
  {
    machineId: "H1",
    runningTime: 62400, // 17.33 hours
    stopTime: 10800, // 3 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5400, // 1.5 hours
  },
  {
    machineId: "H2",
    runningTime: 65520, // 18.2 hours
    stopTime: 8640, // 2.4 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5040, // 1.4 hours
  },
  {
    machineId: "H3",
    runningTime: 63360, // 17.6 hours
    stopTime: 10080, // 2.8 hours
    idleTime: 5400, // 1.5 hours
    offlineTime: 5760, // 1.6 hours
  },

  // Zone M (Grinding)
  {
    machineId: "M1",
    runningTime: 75600, // 21 hours
    stopTime: 1800, // 0.5 hours
    idleTime: 3600, // 1 hour
    offlineTime: 3600, // 1 hour
  },
  {
    machineId: "M2",
    runningTime: 73800, // 20.5 hours
    stopTime: 3600, // 1 hour
    idleTime: 3600, // 1 hour
    offlineTime: 3600, // 1 hour
  },
  {
    machineId: "M3",
    runningTime: 79200, // 22 hours
    stopTime: 1800, // 0.5 hours
    idleTime: 1800, // 0.5 hours
    offlineTime: 1200, // 0.33 hours
  },
]
