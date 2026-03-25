import type { ProductionProgressUpdate, ProductionTask, ProductionReport } from '@/lib/types'

/**
 * Calculates runtime in decimal hours from start and end times
 * @param startTime - ISO 8601 format or HH:mm:ss format
 * @param endTime - ISO 8601 format or HH:mm:ss format
 * @returns Runtime in decimal hours (e.g., 1.5 for 1 hour 30 minutes)
 */
export function calculateRuntime(startTime: string, endTime: string): number {
  try {
    const start = new Date(startTime)
    const end = new Date(endTime)
    
    // If date parsing fails, return 0
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return 0
    }
    
    const diffMs = end.getTime() - start.getTime()
    const diffHours = diffMs / (1000 * 60 * 60)
    
    return Math.max(0, parseFloat(diffHours.toFixed(2)))
  } catch (error) {
    console.error('[v0] Error calculating runtime:', error)
    return 0
  }
}

/**
 * Calculates Availability metric
 * Formula: (Actual Runtime / Scheduled Time) × 100
 * Scheduled time is typically 8 hours per shift
 * @param runtime - Runtime in decimal hours
 * @param scheduledTime - Scheduled production time (default 8 hours)
 * @returns Availability percentage (0-100)
 */
export function calculateAvailability(runtime: number, scheduledTime: number = 8): number {
  if (scheduledTime <= 0) return 0
  const availability = (runtime / scheduledTime) * 100
  return Math.min(100, parseFloat(availability.toFixed(2)))
}

/**
 * Calculates Performance metric
 * Formula: (Actual Output / Target Output) × 100
 * @param actualQty - Actual quantity produced
 * @param targetQty - Target quantity to produce
 * @returns Performance percentage (0-100)
 */
export function calculatePerformance(actualQty: number, targetQty: number): number {
  if (targetQty <= 0) return 0
  const performance = (actualQty / targetQty) * 100
  return Math.min(100, parseFloat(performance.toFixed(2)))
}

/**
 * Calculates Quality metric
 * Formula: ((Actual Output - NG Quantity) / Actual Output) × 100
 * @param actualQty - Actual quantity produced
 * @param ngQty - Number of defective items
 * @returns Quality percentage (0-100)
 */
export function calculateQuality(actualQty: number, ngQty: number): number {
  if (actualQty <= 0) return 100 // Perfect quality if no production
  const goodQty = actualQty - ngQty
  const quality = (goodQty / actualQty) * 100
  return Math.max(0, parseFloat(quality.toFixed(2)))
}

/**
 * Calculates Overall Equipment Effectiveness (OEE)
 * Formula: (Availability × Performance × Quality) / 10000
 * This gives a decimal value (e.g., 0.72 for 72%)
 * Multiply by 100 to get percentage
 * @param availability - Availability percentage (0-100)
 * @param performance - Performance percentage (0-100)
 * @param quality - Quality percentage (0-100)
 * @returns OEE as percentage (0-100)
 */
export function calculateOEE(availability: number, performance: number, quality: number): number {
  const oee = (availability * performance * quality) / 10000
  return parseFloat(oee.toFixed(2))
}

/**
 * Generates a daily production report from production logs
 * Combines task data with production progress updates to create comprehensive reports
 * @param productionLogs - Array of production progress updates from the update page
 * @param tasks - Array of production tasks/assignments
 * @returns Array of daily production reports with calculated metrics
 */
export function generateReportFromProductionLogs(
  productionLogs: ProductionProgressUpdate[],
  tasks: ProductionTask[] = []
): {
  reports: ProductionReport[]
  summary: {
    totalJobs: number
    totalActualQty: number
    totalNGQty: number
    avgAvailability: number
    avgPerformance: number
    avgQuality: number
    avgOEE: number
    totalRuntime: number
  }
} {
  const reports: ProductionReport[] = []
  const taskMap = new Map(tasks.map(t => [t.jobId, t]))
  
  // Group logs by jobId to avoid duplicates
  const logsByJob = new Map<string, ProductionProgressUpdate>()
  productionLogs.forEach(log => {
    logsByJob.set(log.jobId, log)
  })

  // Process each unique job
  logsByJob.forEach((log) => {
    const task = taskMap.get(log.jobId)
    
    // Get target quantity from task or default to log completed quantity
    const targetQty = task?.quantity || log.completedQuantity || 1000
    const actualQty = log.completedQuantity || 0
    const ngQty = log.ngQuantity || 0

    // Calculate runtime (this would come from actual start/end times in production)
    // For mock data, we estimate based on cycle time if available
    const estimatedRuntime = task 
      ? (actualQty / Math.max(1, targetQty)) * 8 // Assume 8 hour shift
      : 8 // Default to 8 hours

    // Calculate OEE metrics
    const availability = calculateAvailability(estimatedRuntime, 8)
    const performance = calculatePerformance(actualQty, targetQty)
    const quality = calculateQuality(actualQty, ngQty)
    const oee = calculateOEE(availability, performance, quality)

    // Extract date from timestamp
    const date = log.timestamp?.split(' ')[2] || new Date().toISOString().split('T')[0]
    
    // Get start and end times from log or estimate
    const startTime = log.timestamp || new Date().toLocaleTimeString()
    const endTime = new Date(new Date(startTime).getTime() + estimatedRuntime * 3600000).toLocaleTimeString()

    const report: ProductionReport = {
      id: `report-${log.jobId}-${date}`,
      stt: reports.length + 1,
      date,
      jobId: log.jobId,
      productCode: log.productCode,
      targetQty,
      process: log.process,
      equipment: log.equipmentName,
      actualQty,
      ngQty,
      startTime,
      endTime,
      runTime: `${estimatedRuntime.toFixed(1)}h`,
      runRate: parseFloat(((actualQty / Math.max(1, targetQty)) * 100).toFixed(2)),
      oee,
    }

    reports.push(report)
  })

  // Calculate summary statistics
  const totalJobs = reports.length
  const totalActualQty = reports.reduce((sum, r) => sum + r.actualQty, 0)
  const totalNGQty = reports.reduce((sum, r) => sum + r.ngQty, 0)
  const totalRuntime = reports.reduce((sum, r) => {
    const hours = parseFloat(r.runTime.replace('h', ''))
    return sum + hours
  }, 0)

  const avgAvailability = totalJobs > 0 
    ? parseFloat((reports.reduce((sum, r) => sum + (r.oee / calculatePerformance(r.actualQty, r.targetQty) / calculateQuality(r.actualQty, r.ngQty) * 10000), 0) / totalJobs).toFixed(2))
    : 0

  const avgPerformance = totalJobs > 0 
    ? parseFloat((reports.reduce((sum, r) => sum + calculatePerformance(r.actualQty, r.targetQty), 0) / totalJobs).toFixed(2))
    : 0

  const avgQuality = totalJobs > 0 
    ? parseFloat((reports.reduce((sum, r) => sum + calculateQuality(r.actualQty, r.ngQty), 0) / totalJobs).toFixed(2))
    : 0

  const avgOEE = totalJobs > 0 
    ? parseFloat((reports.reduce((sum, r) => sum + r.oee, 0) / totalJobs).toFixed(2))
    : 0

  return {
    reports,
    summary: {
      totalJobs,
      totalActualQty,
      totalNGQty,
      avgAvailability,
      avgPerformance,
      avgQuality,
      avgOEE,
      totalRuntime: parseFloat(totalRuntime.toFixed(2)),
    },
  }
}

/**
 * Generates mock production logs for testing
 * Creates realistic production data with variations in OEE performance
 * @returns Array of mock production logs
 */
export function generateMockProductionLogs(): ProductionProgressUpdate[] {
  const mockLogs: ProductionProgressUpdate[] = [
    {
      id: '1',
      timestamp: 'Hôm nay 08:30:00',
      jobId: 'JOB260321001',
      equipmentName: 'VF4-Phay 01',
      productCode: 'SP001',
      process: 'Gia công',
      shift: 'Ca Sáng',
      completedQuantity: 1850,
      ngQuantity: 45,
      stopReasonCode: 'ST001',
      stopReasonName: 'Bảo dưỡng định kỳ',
      stopDuration: 15,
      notes: 'Sản xuất bình thường',
    },
    {
      id: '2',
      timestamp: 'Hôm nay 09:15:00',
      jobId: 'JOB260321002',
      equipmentName: 'VF4-Phay 02',
      productCode: 'SP002',
      process: 'Gia công',
      shift: 'Ca Sáng',
      completedQuantity: 2100,
      ngQuantity: 25,
      stopReasonCode: 'ST002',
      stopReasonName: 'Thay dụng cụ',
      stopDuration: 8,
      notes: 'Hiệu suất cao',
    },
    {
      id: '3',
      timestamp: 'Hôm nay 10:00:00',
      jobId: 'JOB260321003',
      equipmentName: 'VF4-Phay 03',
      productCode: 'SP003',
      process: 'Tinh gia công',
      shift: 'Ca Sáng',
      completedQuantity: 950,
      ngQuantity: 120,
      stopReasonCode: 'ST003',
      stopReasonName: 'Lỗi máy',
      stopDuration: 45,
      notes: 'Gặp vấn đề với độ chính xác',
    },
    {
      id: '4',
      timestamp: 'Hôm nay 10:45:00',
      jobId: 'JOB260321004',
      equipmentName: 'Tiện CNC 01',
      productCode: 'SP004',
      process: 'Tiện',
      shift: 'Ca Sáng',
      completedQuantity: 1500,
      ngQuantity: 30,
      stopReasonCode: 'ST001',
      stopReasonName: 'Bảo dưỡng định kỳ',
      stopDuration: 10,
      notes: 'Tiến độ tốt',
    },
    {
      id: '5',
      timestamp: 'Hôm nay 11:30:00',
      jobId: 'JOB260321005',
      equipmentName: 'Tiện CNC 02',
      productCode: 'SP005',
      process: 'Tiện',
      shift: 'Ca Sáng',
      completedQuantity: 1200,
      ngQuantity: 240,
      stopReasonCode: 'ST004',
      stopReasonName: 'Nguyên nhân khác',
      stopDuration: 60,
      notes: 'Chất lượng sản phẩm kém',
    },
    {
      id: '6',
      timestamp: 'Hôm nay 13:00:00',
      jobId: 'JOB260321006',
      equipmentName: 'Mài 01',
      productCode: 'SP006',
      process: 'Mài',
      shift: 'Ca Chiều',
      completedQuantity: 1800,
      ngQuantity: 35,
      stopReasonCode: 'ST002',
      stopReasonName: 'Thay dụng cụ',
      stopDuration: 12,
      notes: 'Hoạt động bình thường',
    },
    {
      id: '7',
      timestamp: 'Hôm nay 14:00:00',
      jobId: 'JOB260321007',
      equipmentName: 'VF4-Phay 01',
      productCode: 'SP001',
      process: 'Gia công',
      shift: 'Ca Chiều',
      completedQuantity: 2000,
      ngQuantity: 20,
      stopReasonCode: 'ST001',
      stopReasonName: 'Bảo dưỡng định kỳ',
      stopDuration: 5,
      notes: 'Năng suất cao',
    },
    {
      id: '8',
      timestamp: 'Hôm nay 15:00:00',
      jobId: 'JOB260321008',
      equipmentName: 'Tiện CNC 01',
      productCode: 'SP007',
      process: 'Tiện',
      shift: 'Ca Chiều',
      completedQuantity: 800,
      ngQuantity: 350,
      stopReasonCode: 'ST003',
      stopReasonName: 'Lỗi máy',
      stopDuration: 120,
      notes: 'Gặp sự cố kỹ thuật lớn',
    },
    {
      id: '9',
      timestamp: 'Hôm nay 16:00:00',
      jobId: 'JOB260321009',
      equipmentName: 'Mài 01',
      productCode: 'SP008',
      process: 'Mài',
      shift: 'Ca Chiều',
      completedQuantity: 1700,
      ngQuantity: 40,
      stopReasonCode: 'ST002',
      stopReasonName: 'Thay dụng cụ',
      stopDuration: 15,
      notes: 'Tiến độ tốt',
    },
    {
      id: '10',
      timestamp: 'Hôm nay 17:00:00',
      jobId: 'JOB260321010',
      equipmentName: 'VF4-Phay 02',
      productCode: 'SP002',
      process: 'Gia công',
      shift: 'Ca Chiều',
      completedQuantity: 2050,
      ngQuantity: 15,
      stopReasonCode: 'ST001',
      stopReasonName: 'Bảo dưỡng định kỳ',
      stopDuration: 8,
      notes: 'Chất lượng cao',
    },
  ]

  return mockLogs
}

/**
 * Generates mock production tasks for matching with logs
 * @returns Array of mock production tasks
 */
export function generateMockProductionTasks(): ProductionTask[] {
  const mockTasks: ProductionTask[] = [
    {
      id: 'task-1',
      stt: 1,
      jobId: 'JOB260321001',
      equipmentId: '1',
      equipmentName: 'VF4-Phay 01',
      productId: 'SP001',
      productCode: 'SP001',
      process: 'Gia công',
      quantity: 2000,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 92,
      status: 'completed',
    },
    {
      id: 'task-2',
      stt: 2,
      jobId: 'JOB260321002',
      equipmentId: '2',
      equipmentName: 'VF4-Phay 02',
      productId: 'SP002',
      productCode: 'SP002',
      process: 'Gia công',
      quantity: 2000,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 105,
      status: 'completed',
    },
    {
      id: 'task-3',
      stt: 3,
      jobId: 'JOB260321003',
      equipmentId: '3',
      equipmentName: 'VF4-Phay 03',
      productId: 'SP003',
      productCode: 'SP003',
      process: 'Tinh gia công',
      quantity: 1000,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'medium',
      progress: 95,
      status: 'completed',
    },
    {
      id: 'task-4',
      stt: 4,
      jobId: 'JOB260321004',
      equipmentId: '4',
      equipmentName: 'Tiện CNC 01',
      productId: 'SP004',
      productCode: 'SP004',
      process: 'Tiện',
      quantity: 1500,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 100,
      status: 'completed',
    },
    {
      id: 'task-5',
      stt: 5,
      jobId: 'JOB260321005',
      equipmentId: '5',
      equipmentName: 'Tiện CNC 02',
      productId: 'SP005',
      productCode: 'SP005',
      process: 'Tiện',
      quantity: 1500,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'medium',
      progress: 80,
      status: 'completed',
    },
    {
      id: 'task-6',
      stt: 6,
      jobId: 'JOB260321006',
      equipmentId: '6',
      equipmentName: 'Mài 01',
      productId: 'SP006',
      productCode: 'SP006',
      process: 'Mài',
      quantity: 1800,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'medium',
      progress: 100,
      status: 'completed',
    },
    {
      id: 'task-7',
      stt: 7,
      jobId: 'JOB260321007',
      equipmentId: '1',
      equipmentName: 'VF4-Phay 01',
      productId: 'SP001',
      productCode: 'SP001',
      process: 'Gia công',
      quantity: 2000,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 100,
      status: 'completed',
    },
    {
      id: 'task-8',
      stt: 8,
      jobId: 'JOB260321008',
      equipmentId: '4',
      equipmentName: 'Tiện CNC 01',
      productId: 'SP007',
      productCode: 'SP007',
      process: 'Tiện',
      quantity: 1500,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 53,
      status: 'completed',
    },
    {
      id: 'task-9',
      stt: 9,
      jobId: 'JOB260321009',
      equipmentId: '6',
      equipmentName: 'Mài 01',
      productId: 'SP008',
      productCode: 'SP008',
      process: 'Mài',
      quantity: 1800,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'medium',
      progress: 94,
      status: 'completed',
    },
    {
      id: 'task-10',
      stt: 10,
      jobId: 'JOB260321010',
      equipmentId: '2',
      equipmentName: 'VF4-Phay 02',
      productId: 'SP002',
      productCode: 'SP002',
      process: 'Gia công',
      quantity: 2000,
      startDate: '2026-03-21',
      endDate: '2026-03-21',
      priority: 'high',
      progress: 102,
      status: 'completed',
    },
  ]

  return mockTasks
}
