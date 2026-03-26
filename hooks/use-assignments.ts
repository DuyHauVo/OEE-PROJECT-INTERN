'use client'

import { useShallow } from 'zustand/react/shallow'
import {
  useProductionStore,
  type ProductionStoreState,
} from '@/features/production/store/production.store'
import type { ProductionAssignment } from '@/lib/types'
import type { TaskProductionData } from '@/features/production/types/assignments-ui'

export interface AssignmentsUiState {
  tasks: ProductionAssignment[]
  productionData: Map<string, TaskProductionData>
  addTask: ProductionStoreState['addTask']
  updateTask: ProductionStoreState['updateTask']
  deleteTask: ProductionStoreState['deleteTask']
  getTasks: ProductionStoreState['getTasks']
  getTaskById: ProductionStoreState['getTaskById']
  updateProductionData: ProductionStoreState['updateProductionData']
  getProductionData: ProductionStoreState['getProductionData']
}

/** @deprecated Use `useAssignments` */
export type TasksContextType = AssignmentsUiState

export function useAssignments(): AssignmentsUiState {
  return useProductionStore(
    useShallow((s) => ({
      tasks: s.assignments,
      productionData: s.productionData,
      addTask: s.addTask,
      updateTask: s.updateTask,
      deleteTask: s.deleteTask,
      getTasks: s.getTasks,
      getTaskById: s.getTaskById,
      updateProductionData: s.updateProductionData,
      getProductionData: s.getProductionData,
    })),
  )
}

/** @deprecated Use `useAssignments` */
export function useTasksContext(): AssignmentsUiState {
  return useAssignments()
}
