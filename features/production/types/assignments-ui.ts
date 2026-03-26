export interface ProductionMetrics {
  availability: number
  performance: number
  quality: number
  oee: number
  runningTime: number
  totalTime: number
}

export interface NGEntry {
  id: string
  quantity: number
  reason: string
  /** UI may use `time` or ISO-style `timestamp` */
  timestamp?: string
  time?: string
}

export interface StoppageEntry {
  id: string
  interval: string
  reason: string
  timestamp?: string
  time?: string
}

export interface TaskProductionData {
  taskId: string
  cumulativeQuantity: number
  ngQuantity: number
  metrics: ProductionMetrics
  ngEntries: NGEntry[]
  stoppageEntries: StoppageEntry[]
  updatedAt: string
}
