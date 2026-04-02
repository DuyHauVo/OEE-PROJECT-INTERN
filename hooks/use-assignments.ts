'use client'

import { useMemo } from 'react'
import {
  useProductionStore,
} from '@/features/production/store/production.store'
import type { ProductionAssignment } from '@/lib/types'
import type { TaskProductionData } from '@/features/production/types/assignments-ui'
import {
  type Assignment,
  assignmentsApi,
  toProductionAssignment,
} from '@/features/production/api/assignments.api'
import {
  useAssignmentsQuery,
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
  useUpdateAssignmentMutation,
  useUpdateAssignmentStatusMutation,
} from '@/features/production/hooks/useAssignmentsApi'

export interface AssignmentsUiState {
  tasks: ProductionAssignment[]
  pendingTasks: ProductionAssignment[]
  productionData: Map<string, TaskProductionData>
  addTask: (task: Omit<ProductionAssignment, 'id' | 'jobId'> & { id?: string; jobId?: string }) => void
  updateTask: (id: string, updates: Partial<ProductionAssignment>) => void
  deleteTask: (id: string) => void
  getTasks: () => ProductionAssignment[]
  getTaskById: (id: string) => ProductionAssignment | undefined
  updateProductionData: (taskId: string, data: Partial<TaskProductionData>) => void
  getProductionData: (taskId: string) => TaskProductionData | undefined
}

/** @deprecated Use `useAssignments` */
export type TasksContextType = AssignmentsUiState

export function useAssignments(): AssignmentsUiState {
  const { data } = useAssignmentsQuery()
  const createMutation = useCreateAssignmentMutation()
  const updateMutation = useUpdateAssignmentMutation()
  const updateStatusMutation = useUpdateAssignmentStatusMutation()
  const deleteMutation = useDeleteAssignmentMutation()

  const productionData = useProductionStore((s) => s.productionData)
  const updateProductionData = useProductionStore((s) => s.updateProductionData)
  const getProductionData = useProductionStore((s) => s.getProductionData)

  const tasks = useMemo(
    () => (data || []).map(toProductionAssignment),
    [data],
  )
  
  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status === 'pending'),
    [tasks]
  )

  const addTask = (task: Omit<ProductionAssignment, 'id' | 'jobId'> & { id?: string; jobId?: string }) => {
    const shouldAutoGenerateJobId = Boolean(task.parentJobId)
    void createMutation.mutateAsync({
      jobId: shouldAutoGenerateJobId ? undefined : task.jobId,
      parentJobId: task.parentJobId,
      assetId: task.equipmentId,
      productId: task.productId,
      process: task.process,
      targetQuantity: task.targetQuantity,
      standardTimeSec: Number(task.standardTime || 0),
      startDate: task.startDate,
      endDate: task.endDate,
      notes: task.notes,
    })
  }

  const updateTask = (id: string, updates: Partial<ProductionAssignment>) => {
    const task = tasks.find((t) => t.id === id)
    if (!task) return

    if (updates.status) {
      const statusMap: Record<ProductionAssignment['status'], Assignment['status']> = {
        pending: 'ASSIGNED',
        'in-progress': 'IN_PROGRESS',
        completed: 'COMPLETED',
      }
      void updateStatusMutation.mutateAsync({ id, status: statusMap[updates.status] })
      return
    }

    void updateMutation.mutateAsync({
      id,
      dto: {
        jobId: updates.jobId ?? task.jobId,
        assetId: updates.equipmentId ?? task.equipmentId,
        productId: updates.productId ?? task.productId,
        process: updates.process ?? task.process,
        targetQuantity: updates.targetQuantity ?? task.targetQuantity,
        standardTimeSec: Number(updates.standardTime ?? task.standardTime ?? 0),
        startDate: updates.startDate ?? task.startDate,
        endDate: updates.endDate ?? task.endDate,
        notes: updates.notes ?? task.notes,
      },
    })
  }

  const deleteTask = (id: string) => {
    void deleteMutation.mutateAsync(id)
  }

  return {
    tasks,
    pendingTasks,
    productionData,
    addTask,
    updateTask,
    deleteTask,
    getTasks: () => tasks,
    getTaskById: (id: string) => tasks.find((t) => t.id === id),
    updateProductionData,
    getProductionData,
  }
}

/** @deprecated Use `useAssignments` */
export function useTasksContext(): AssignmentsUiState {
  return useAssignments()
}
