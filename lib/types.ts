// Master Data Types
export interface ProductionArea {
  id: string
  code: string
  name: string
  description: string
  status: 'active' | 'inactive'
}

export interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  description: string
  status: 'active' | 'inactive'
}

// Extended Device Type with IoT and Products
export interface DeviceIoTConfig {
  gatewayId: string
  gatewayName: string
  deviceId: string
  lastSyncTime?: string
}

export interface VariableMapping {
  id: string
  variableName: string
  telemetryKey: string
  dataType: 'Integer' | 'Float' | 'Boolean' | 'String'
  unit: string
  role: 'State' | 'Counter' | 'Custom'
  liveValue?: string
}

export interface StatusRule {
  value: number
  status: string
  color: string
}

export interface ProductCycle {
  id: string
  productId: string
  productCode: string
  productName: string
  cycleTime: number
  targetQuantity: number
  status: 'active' | 'inactive'
  addedDate: string
}

export interface Device extends Equipment {
  iotConfig?: DeviceIoTConfig
  variableMappings?: VariableMapping[]
  statusRules?: StatusRule[]
  productCycles?: ProductCycle[]
  outputMode?: 'Accumulative' | 'Batch'
}

export interface Product {
  id: string
  code: string
  name: string
  unit: string
  description: string
  status: 'ACTIVE' | 'INACTIVE'
}

export type StoppageReasonAssetApplyScope = 'ALL' | 'SPECIFIC'

export interface StoppageReason {
  id: string
  code: string
  name: string
  type: 'stop' | 'error'
  /** ALL = all assets; SPECIFIC = only listed assetIds */
  assetApplyScope: StoppageReasonAssetApplyScope
  assetIds: string[]
  description: string
  status: 'active' | 'inactive'
}

export type NgReasonProductApplyScope = 'ALL' | 'SPECIFIC'

export interface NGReason {
  id: string
  code: string
  name: string
  /** ALL = all products; SPECIFIC = only listed productIds */
  productApplyScope: NgReasonProductApplyScope
  productIds: string[]
  description: string
  status: 'active' | 'inactive'
}

export interface BreakTime {
  id: string
  from: string
  to: string
}

export interface WorkShift {
  id: string
  code: string
  name: string
  startTime: string
  endTime: string
  breakTimes: BreakTime[]
  status: 'active' | 'inactive'
}

export const WORK_DAY_OF_WEEK_VALUES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export type WorkDayOfWeek = (typeof WORK_DAY_OF_WEEK_VALUES)[number]

export interface WorkSchedule {
  id: string
  code: string
  name: string
  shiftIds: string[]
  workDays: WorkDayOfWeek[]
  effectiveFrom: string
  effectiveTo: string
  description?: string
  status: 'ACTIVE' | 'INACTIVE'
}

// Production Types
export interface ProductionAssignment {
  id: string
  jobId: string
  parentJobId?: string
  equipmentId: string
  equipmentName: string
  productId: string
  productCode: string
  process: string
  targetQuantity: number
  standardTime: string
  startDate: string
  endDate: string
  status: 'pending' | 'in-progress' | 'completed'
  notes: string
}

export interface ProductionTask {
  id: string
  stt: number
  jobId: string
  equipmentId: string
  equipmentName: string
  productId: string
  productCode: string
  process: string
  quantity: number
  startDate: string
  endDate: string
  priority: 'high' | 'medium' | 'low'
  progress: number
  status: 'pending' | 'in-progress' | 'completed'
}

export interface ProductionReport {
  id: string
  stt: number
  date: string
  jobId: string
  productCode: string
  targetQty: number
  process: string
  equipment: string
  actualQty: number
  ngQty: number
  startTime: string
  endTime: string
  runTime: string
  runRate: number
  oee: number
}

// OEE Dashboard Types
export interface MachineOEE {
  id: string
  name: string
  area: string
  status: 'running' | 'idle' | 'error'
  runTime: string
  targetQty: number
  actualQty: number
  ngQty: number
  availability: number
  availabilityTrend: number
  performance: number
  performanceTrend: number
  quality: number
  qualityTrend: number
  oee: number
  oeeTrend: number
  shiftTime: string
  alert?: string
}

// NG Statistics Types
export interface NGStatistics {
  totalNG: number
  ngRate: number
  ngTrend: number
  rateTrend: number
  topMachine: {
    name: string
    count: number
    rate: number
  }
  topReason: {
    name: string
    count: number
    percentage: number
  }
  dailyData: { date: string; count: number }[]
  reasonBreakdown: { name: string; count: number; percentage: number; color: string }[]
  // NG by Equipment Data
  equipmentData: { name: string; count: number }[]
  // NG Reason by Equipment (Stacked Chart)
  equipmentReasonData: { [key: string]: any }[]
  // Pareto Data
  paretoData: { reason: string; count: number; percentage: number }[]
  // Detail Table Data
  detailTable: { rank: number; reason: string; equipment: string; quantity: number; percentage: number; cumulative: number }[]
}

// Production Progress Update Types
export interface ProductionProgressUpdate {
  id: string
  timestamp: string
  jobId: string
  equipmentName: string
  productCode: string
  process: string
  shift: string
  completedQuantity: number
  ngQuantity: number
  stopReasonCode: string
  stopReasonName: string
  stopDuration: number
  notes: string
}

// Weekly Plan Types
export interface WeeklyPlanItem {
  id: string
  jobId: string
  productCode: string
  process: string
  targetQty: number
  completedQty?: number
  status: 'completed' | 'in-progress' | 'pending'
}

export interface WeeklyPlanMachine {
  id: string
  name: string
  code: string
  status: 'running' | 'idle' | 'has-job'
  schedule: {
    [date: string]: WeeklyPlanItem[]
  }
}
