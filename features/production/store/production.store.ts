import { create } from 'zustand'
import type {
  ProductionAssignment,
  ProductionProgressUpdate,
  ProductionTask,
  WeeklyPlanItem,
} from '@/lib/types'
import {
  productionAssignments as initialAssignments,
  productionTasks,
  productionProgressUpdates,
} from '@/features/mock-data'
import type { TaskProductionData } from '@/features/production/types/assignments-ui'

/** Workflow tracking fields on top of MES production task (status matches {@link ProductionTask}) */
export interface WorkflowTask extends ProductionTask {
  actualStartTime?: string
  actualEndTime?: string
  /** Populated when task mirrors a production assignment */
  standardTime?: string
  targetQuantity?: number
}

const emptyMetrics = (): TaskProductionData['metrics'] => ({
  availability: 0,
  performance: 0,
  quality: 0,
  oee: 0,
  runningTime: 0,
  totalTime: 0,
})

export interface ProductionStoreState {
  /** Planning / assignment UI (MES assignments) */
  assignments: ProductionAssignment[]
  productionData: Map<string, TaskProductionData>
  /** Execution tasks (from productionTasks mock), previously `assignmentTasks` */
  assignmentTasks: WorkflowTask[]
  progressLogs: ProductionProgressUpdate[]

  addTask: (task: Omit<ProductionAssignment, 'id'> & { id?: string }) => void
  updateTask: (id: string, updates: Partial<ProductionAssignment>) => void
  deleteTask: (id: string) => void
  getTasks: () => ProductionAssignment[]
  getTaskById: (id: string) => ProductionAssignment | undefined
  updateProductionData: (taskId: string, data: Partial<TaskProductionData>) => void
  getProductionData: (taskId: string) => TaskProductionData | undefined

  createTask: (
    task: Partial<WorkflowTask> & {
      targetQuantity?: number
    } & Pick<
      WorkflowTask,
      'jobId' | 'equipmentId' | 'equipmentName' | 'productCode' | 'process' | 'startDate' | 'endDate'
    >,
  ) => WorkflowTask
  startTask: (taskId: string) => void
  completeTask: (taskId: string) => void
  addProgressLog: (
    update: Omit<ProductionProgressUpdate, 'id' | 'timestamp'> & {
      id?: string
      timestamp?: string
    },
  ) => void
  updateTaskStatus: (taskId: string, status: ProductionTask['status']) => void

  getTasksByDate: (date: string) => WorkflowTask[]
  getTasksByEquipment: (equipmentId: string) => WorkflowTask[]
  getTasksByWeek: (weekStart: Date) => WorkflowTask[]
  getCompletedQuantity: (taskId: string) => number
  getProgressForTask: (taskId: string) => ProductionProgressUpdate[]
  getProgressLogs: () => ProductionProgressUpdate[]

  getWeeklyPlanData: (weekStart: Date) => Map<string, WeeklyPlanItem[]>
  getMachineStats: (equipmentId: string) => {
    total: number
    completed: number
    running: number
    pending: number
  }
}

const seededWorkflowTasks: WorkflowTask[] = productionTasks.map((task) => ({
  ...task,
  status: task.status,
}))

export const useProductionStore = create<ProductionStoreState>((set, get) => ({
  assignments: initialAssignments as ProductionAssignment[],
  productionData: new Map(),
  assignmentTasks: seededWorkflowTasks,
  progressLogs: [...productionProgressUpdates],

  addTask: (task) => {
    const newTask: ProductionAssignment = {
      ...task,
      id: task.id || `TASK-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      status: 'pending',
    }
    set((s) => ({ assignments: [...s.assignments, newTask] }))
  },

  updateTask: (id, updates) => {
    set((s) => ({
      assignments: s.assignments.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }))
  },

  deleteTask: (id) => {
    set((s) => {
      const productionData = new Map(s.productionData)
      productionData.delete(id)
      return {
        assignments: s.assignments.filter((t) => t.id !== id),
        productionData,
      }
    })
  },

  getTasks: () => get().assignments,

  getTaskById: (id) => get().assignments.find((t) => t.id === id),

  updateProductionData: (taskId, data) => {
    set((s) => {
      const productionData = new Map(s.productionData)
      const existing =
        productionData.get(taskId) ||
        ({
          taskId,
          cumulativeQuantity: 0,
          ngQuantity: 0,
          metrics: emptyMetrics(),
          ngEntries: [],
          stoppageEntries: [],
          updatedAt: new Date().toISOString(),
        } satisfies TaskProductionData)
      productionData.set(taskId, {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      })
      return { productionData }
    })
  },

  getProductionData: (taskId) => get().productionData.get(taskId),

  createTask: (taskData) => {
    const td = taskData as Partial<WorkflowTask> & {
      targetQuantity?: number
    }
    const quantity = td.quantity ?? td.targetQuantity ?? 0
    const newTask: WorkflowTask = {
      stt: td.stt ?? 0,
      jobId: td.jobId!,
      equipmentId: td.equipmentId!,
      equipmentName: td.equipmentName!,
      productId: td.productId ?? '',
      productCode: td.productCode!,
      process: td.process!,
      quantity,
      targetQuantity: td.targetQuantity ?? quantity,
      standardTime: td.standardTime,
      startDate: td.startDate!,
      endDate: td.endDate!,
      priority: td.priority ?? 'medium',
      progress: td.progress ?? 0,
      id: `task-${Date.now()}`,
      status: 'pending',
      actualStartTime: td.actualStartTime,
      actualEndTime: td.actualEndTime,
    }

    set((state) => ({
      assignmentTasks: [...state.assignmentTasks, newTask],
    }))

    return newTask
  },

  startTask: (taskId: string) => {
    set((state) => {
      const task = state.assignmentTasks.find((t) => t.id === taskId)
      if (!task) return state

      const updatedTask: WorkflowTask = {
        ...task,
        status: 'in-progress',
        actualStartTime: new Date().toISOString(),
      }

      return {
        assignmentTasks: state.assignmentTasks.map((t) => (t.id === taskId ? updatedTask : t)),
      }
    })
  },

  completeTask: (taskId: string) => {
    set((state) => {
      const task = state.assignmentTasks.find((t) => t.id === taskId)
      if (!task) return state

      const updatedTask: WorkflowTask = {
        ...task,
        status: 'completed',
        actualEndTime: new Date().toISOString(),
      }

      return {
        assignmentTasks: state.assignmentTasks.map((t) => (t.id === taskId ? updatedTask : t)),
      }
    })
  },

  addProgressLog: (update) => {
    const newLog: ProductionProgressUpdate = {
      ...update,
      id: update.id ?? `log-${Date.now()}`,
      timestamp: update.timestamp ?? new Date().toLocaleString('vi-VN'),
    }

    set((state) => ({
      progressLogs: [...state.progressLogs, newLog],
    }))
  },

  updateTaskStatus: (taskId: string, status: ProductionTask['status']) => {
    set((state) => {
      const task = state.assignmentTasks.find((t) => t.id === taskId)
      if (!task) return state

      const updatedTask: WorkflowTask = {
        ...task,
        status,
      }

      return {
        assignmentTasks: state.assignmentTasks.map((t) => (t.id === taskId ? updatedTask : t)),
      }
    })
  },

  getTasksByDate: (date: string) => {
    const state = get()
    return state.assignmentTasks.filter((t) => t.startDate === date)
  },

  getTasksByEquipment: (equipmentId: string) => {
    const state = get()
    return state.assignmentTasks.filter((t) => t.equipmentId === equipmentId)
  },

  getTasksByWeek: (weekStart: Date) => {
    const state = get()
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    return state.assignmentTasks.filter((t) => {
      const startDate = new Date(t.startDate)
      return startDate >= weekStart && startDate <= weekEnd
    })
  },

  getCompletedQuantity: (taskId: string) => {
    const state = get()
    return state.progressLogs
      .filter((log) => log.jobId === state.assignmentTasks.find((t) => t.id === taskId)?.jobId)
      .reduce((sum, log) => sum + log.completedQuantity, 0)
  },

  getProgressForTask: (taskId: string) => {
    const state = get()
    const task = state.assignmentTasks.find((t) => t.id === taskId)
    if (!task) return []
    return state.progressLogs.filter((log) => log.jobId === task.jobId)
  },

  getProgressLogs: () => {
    const state = get()
    return state.progressLogs
  },

  getWeeklyPlanData: (weekStart: Date) => {
    const state = get()
    const tasksForWeek = get().getTasksByWeek(weekStart)
    const weeklyData = new Map<string, WeeklyPlanItem[]>()

    tasksForWeek.forEach((task) => {
      const date = task.startDate
      const completedQty = state.progressLogs
        .filter((log) => log.jobId === task.jobId)
        .reduce((sum, log) => sum + log.completedQuantity, 0)

      const item: WeeklyPlanItem = {
        id: task.id,
        jobId: task.jobId,
        productCode: task.productCode,
        process: task.process,
        targetQty: task.quantity,
        completedQty,
        status: task.status as 'completed' | 'in-progress' | 'pending',
      }

      if (!weeklyData.has(date)) {
        weeklyData.set(date, [])
      }
      weeklyData.get(date)!.push(item)
    })

    return weeklyData
  },

  getMachineStats: (equipmentId: string) => {
    const state = get()
    const tasksForMachine = state.assignmentTasks.filter((t) => t.equipmentId === equipmentId)

    return {
      total: tasksForMachine.length,
      completed: tasksForMachine.filter((t) => t.status === 'completed').length,
      running: tasksForMachine.filter((t) => t.status === 'in-progress').length,
      pending: tasksForMachine.filter((t) => t.status === 'pending').length,
    }
  },
}))
