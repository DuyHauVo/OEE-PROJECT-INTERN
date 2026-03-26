import type {
  ProductionAssignment,
  ProductionProgressUpdate,
  ProductionTask,
  WeeklyPlanMachine,
} from '@/lib/types'
import {
  productionAssignments,
  productionProgressUpdates,
  productionTasks,
  weeklyPlanMachines,
} from '@/features/mock-data'

export const productionMockApi = {
  getAssignments: async (): Promise<ProductionAssignment[]> => productionAssignments,
  getTasks: async (): Promise<ProductionTask[]> => productionTasks,
  getProgressUpdates: async (): Promise<ProductionProgressUpdate[]> =>
    productionProgressUpdates,
  getWeeklyPlanMachines: async (): Promise<WeeklyPlanMachine[]> =>
    weeklyPlanMachines,
}
