// ==================== Master Data Types ====================

export interface ProductionArea {
  id: string
  _id?: string
  code?: string
  name?: string
  areaCode?: string // Backend consistency
  areaName?: string // Backend consistency
  description: string
  status: 'active' | 'inactive'
  levelId?: string
  parentId?: string | null
}

export interface Product {
  id: string
  _id?: string
  code: string
  name: string
  description?: string
  unit?: string
  status?: 'active' | 'inactive'
}

export interface StoppageReason {
  id: string
  _id?: string
  code: string
  name: string
  type: 'stop' | 'error'
  equipmentApplied?: string
  description: string
  status: 'active' | 'inactive'
}

export interface NGReason {
  id: string
  _id?: string
  code: string
  name: string
  productApplied?: string
  description: string
  status: 'active' | 'inactive'
}

// ==================== Work / HR Types ====================

export interface BreakTime {
  _id?: string
  startTime: string
  endTime: string
}

export interface WorkShift {
  id: string
  _id?: string
  shiftCode: string
  shiftName: string
  startTime: string
  endTime: string
  breakTime: BreakTime[]
}

export interface WorkSchedule {
  id: string
  _id?: string
  code: string
  name: string
  shifts: string[]
  workDays: string[]
  effectiveFrom: string
  effectiveTo: string
  status: 'active' | 'inactive'
}

export interface Employee {
  id: string
  _id?: string
  employeeId: string
  name: string
  department?: string
}

// ==================== Production Types ====================

export interface Shift {
  shiftName: string
  status: string
  employeeName: string[]
  actualQuantity?: number
  updatedAt?: string
}

export interface ProductionTask {
  id?: string
  _id?: string
  date: string
  startDate?: string
  endDate?: string
  status?: string
  stt?: number
  key: string
  deviceName: string
  equipmentName?: string // Compatibility
  jobId: string
  productId: string
  productCode?: string // Compatibility
  productName?: string
  targetQuantity: number
  actualQuantity?: number
  ngQuantity?: number
  standardTime?: number
  notes?: string
  priority?: 'low' | 'medium' | 'high'
  process?: string
  progress?: number // Compatibility
  shifts: Shift[]
  actualStartTime?: string | Date
  actualEndTime?: string | Date
  createdAt?: string | Date
  updatedAt?: string | Date
  defects?: ProductionDefect[]
}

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
  stopReasonCode?: string
  stopReasonName?: string
  stopDuration?: number
  notes?: string
  defects?: ProductionDefect[]
}

export interface ProductionDefect {
  id?: string
  _id?: string
  jobId: string
  deviceId: string
  quantity: number
  reason: string
  note?: string
  shiftName?: string
  operator?: string
  createdAt?: string | Date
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

// ==================== IOT / DataHub Types ====================

export interface Device {
  id: string;
  _id?: string;
  key: string;
  deviceName: string;
  areaName: string;
  lineName?: string;
  model: string;
  manufacturer?: string;
  yearOfInstall?: string;
  technicalSpecifications?: string;
  purchaseDate: string;
  status: 'active' | 'inactive';
  tbDeviceId?: string;
  protocol?: string;
  accessToken?: string;
  description?: string;
  gatewayId?: string;
}

export interface Gateway extends Device {
  gatewayId: string;
  gatewayName: string;
}

export interface EntityGroup {
  id: string | { id: string; entityType: string };
  name: string;
  type?: string;
}

// ==================== OEE / Dashboard Visual Types ====================

export interface MachineOEE {
  id: string
  name: string
  area: string
  status: 'running' | 'idle' | 'error' | 'Offline' | 'Chạy' | 'Dừng' | 'Chờ'
  runTime: string
  targetQty: number
  actualQty: number
  ngQty: number
  availability: number
  performance: number
  quality: number
  oee: number
  shiftTime?: string
  alert?: string
}

export interface NGStatistics {
  totalNG: number
  ngRate: number
  ngTrend: number
  rateTrend?: number
  topMachine: { name: string; count: number; rate: number }
  topReason: { name: string; count: number; percentage: number }
  dailyData: { date: string; count: number }[]
  reasonBreakdown: { name: string; count: number; percentage: number; color: string }[]
}

// ==================== Production Assignment & Weekly Plan Types ====================

export interface ProductionAssignment {
  id: string
  jobId: string
  equipmentId: string
  equipmentName: string
  productId: string
  productCode: string
  process: string
  targetQuantity: number
  standardTime?: string
  startDate: string
  endDate: string
  status: 'pending' | 'in-progress' | 'completed' | 'paused'
  notes?: string
}

export interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  description?: string
  status: 'active' | 'inactive'
}

export interface WeeklyPlanScheduleItem {
  id: string
  jobId: string
  productCode: string
  process: string
  targetQty: number
  completedQty?: number
  status: 'completed' | 'in-progress' | 'pending' | 'paused'
}

export interface WeeklyPlanMachine {
  id: string
  name: string
  code: string
  status: string
  schedule: Record<string, WeeklyPlanScheduleItem[]>
}

// ==================== Downtime Types ====================

export interface DowntimeInterval {
  startTime: string
  endTime: string
}

export interface Downtime {
  id: string
  _id?: string
  key: string
  deviceName: string
  date: string
  interval: DowntimeInterval[]
  reasonName: string
  createdAt?: string
  updatedAt?: string
}

