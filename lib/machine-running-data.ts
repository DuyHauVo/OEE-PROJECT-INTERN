// Machine operational data with hourly granularity for 30 days
export interface MachineOperationalData {
  machineId: string
  area: "P" | "T" | "H" | "M"
  date: string
  segments: {
    status: "running" | "stop" | "idle" | "offline"
    startTime: number // seconds from 00:00
    endTime: number // seconds from 00:00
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

  const today = new Date("2026-03-24")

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
  // Khu P (Phay)
  { machineId: "P1" }, { machineId: "P2" }, { machineId: "P3" }, { machineId: "P4" }, { machineId: "P5" }, { machineId: "P6" },
  // Khu T (Tiện)
  { machineId: "T1" }, { machineId: "T2" }, { machineId: "T3" }, { machineId: "T4" },
  // Khu H (Hàn)
  { machineId: "H1" }, { machineId: "H2" }, { machineId: "H3" },
  // Khu M (Mài)
  { machineId: "M1" }, { machineId: "M2" }, { machineId: "M3" },
]
