import { create } from 'zustand'
import type { ProductionTask, ProductionProgressUpdate, WeeklyPlanItem } from '@/lib/types'

// Task Status Enum
export enum TaskStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
}

// Extended task with full workflow tracking
export interface WorkflowTask extends ProductionTask {
  actualStartTime?: string
  actualEndTime?: string
  status: TaskStatus
}

// Production Store State
interface ProductionStoreState {
  // Task Management
  assignmentTasks: WorkflowTask[]
  runningTasks: WorkflowTask[]
  progressLogs: ProductionProgressUpdate[]

  // Task Actions
  createTask: (task: Omit<WorkflowTask, 'id' | 'status'>) => WorkflowTask
  startTask: (taskId: string) => void
  completeTask: (taskId: string) => void
  addProgressLog: (update: Omit<ProductionProgressUpdate, 'id' | 'timestamp'>) => void
  updateTaskStatus: (taskId: string, status: TaskStatus) => void

  // Get Methods
  getTasksByDate: (date: string) => WorkflowTask[]
  getTasksByEquipment: (equipmentId: string) => WorkflowTask[]
  getTasksByWeek: (weekStart: Date) => WorkflowTask[]
  getCompletedQuantity: (taskId: string) => number
  getProgressForTask: (taskId: string) => ProductionProgressUpdate[]

  // Weekly Plan Aggregation
  getWeeklyPlanData: (weekStart: Date) => Map<string, WeeklyPlanItem[]>
  getMachineStats: (equipmentId: string) => {
    total: number
    completed: number
    running: number
    pending: number
  }
}

// Create Zustand Store
export const useProductionStore = create<ProductionStoreState>((set, get) => ({
  assignmentTasks: [],
  runningTasks: [],
  progressLogs: [],

  // Create a new task from production assignment
  createTask: (taskData) => {
    const newTask: WorkflowTask = {
      ...taskData,
      id: `task-${Date.now()}`,
      status: TaskStatus.PENDING,
    }

    set((state) => ({
      assignmentTasks: [...state.assignmentTasks, newTask],
    }))

    return newTask
  },

  // Start production on a task
  startTask: (taskId: string) => {
    set((state) => {
      const task = state.assignmentTasks.find((t) => t.id === taskId)
      if (!task) return state

      const updatedTask: WorkflowTask = {
        ...task,
        status: TaskStatus.RUNNING,
        actualStartTime: new Date().toISOString(),
      }

      return {
        assignmentTasks: state.assignmentTasks.map((t) => (t.id === taskId ? updatedTask : t)),
        runningTasks: [...state.runningTasks, updatedTask],
      }
    })
  },

  // Complete a task
  completeTask: (taskId: string) => {
    set((state) => {
      const task = state.assignmentTasks.find((t) => t.id === taskId)
      if (!task) return state

      const updatedTask: WorkflowTask = {
        ...task,
        status: TaskStatus.COMPLETED,
        actualEndTime: new Date().toISOString(),
      }

      return {
        assignmentTasks: state.assignmentTasks.map((t) => (t.id === taskId ? updatedTask : t)),
        runningTasks: state.runningTasks.filter((t) => t.id !== taskId),
      }
    })
  },

  // Add progress log entry
  addProgressLog: (update) => {
    const newLog: ProductionProgressUpdate = {
      ...update,
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString('vi-VN'),
    }

    set((state) => ({
      progressLogs: [...state.progressLogs, newLog],
    }))
  },

  // Update task status
  updateTaskStatus: (taskId: string, status: TaskStatus) => {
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

  // Get tasks by date
  getTasksByDate: (date: string) => {
    const state = get()
    return state.assignmentTasks.filter((t) => t.startDate === date)
  },

  // Get tasks by equipment
  getTasksByEquipment: (equipmentId: string) => {
    const state = get()
    return state.assignmentTasks.filter((t) => t.equipmentId === equipmentId)
  },

  // Get tasks for a specific week
  getTasksByWeek: (weekStart: Date) => {
    const state = get()
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    return state.assignmentTasks.filter((t) => {
      const startDate = new Date(t.startDate)
      return startDate >= weekStart && startDate <= weekEnd
    })
  },

  // Get total completed quantity for a task from progress logs
  getCompletedQuantity: (taskId: string) => {
    const state = get()
    return state.progressLogs
      .filter((log) => log.jobId === state.assignmentTasks.find((t) => t.id === taskId)?.jobId)
      .reduce((sum, log) => sum + log.completedQuantity, 0)
  },

  // Get all progress records for a task
  getProgressForTask: (taskId: string) => {
    const state = get()
    const task = state.assignmentTasks.find((t) => t.id === taskId)
    if (!task) return []
    return state.progressLogs.filter((log) => log.jobId === task.jobId)
  },

  // Get all progress logs
  getProgressLogs: () => {
    const state = get()
    return state.progressLogs
  },

  // Get weekly plan aggregated data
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
        status: task.status as any,
      }

      if (!weeklyData.has(date)) {
        weeklyData.set(date, [])
      }
      weeklyData.get(date)!.push(item)
    })

    return weeklyData
  },

  // Get machine statistics for a specific equipment
  getMachineStats: (equipmentId: string) => {
    const state = get()
    const tasksForMachine = state.assignmentTasks.filter((t) => t.equipmentId === equipmentId)

    return {
      total: tasksForMachine.length,
      completed: tasksForMachine.filter((t) => t.status === TaskStatus.COMPLETED).length,
      running: tasksForMachine.filter((t) => t.status === TaskStatus.RUNNING).length,
      pending: tasksForMachine.filter((t) => t.status === TaskStatus.PENDING).length,
    }
  },
}))
