'use client'

import { useQuery } from '@tanstack/react-query'
import { productionMockApi } from '@/features/production/api/production-mock.api'

export const PRODUCTION_ASSIGNMENTS_KEY = ['production-mock', 'assignments'] as const
export const PRODUCTION_TASKS_KEY = ['production-mock', 'tasks'] as const
export const PRODUCTION_PROGRESS_UPDATES_KEY = ['production-mock', 'progress-updates'] as const
export const WEEKLY_PLAN_MACHINES_KEY = ['production-mock', 'weekly-plan-machines'] as const

export function useProductionAssignmentsMock() {
  return useQuery({
    queryKey: PRODUCTION_ASSIGNMENTS_KEY,
    queryFn: productionMockApi.getAssignments,
  })
}

export function useProductionTasksMock() {
  return useQuery({
    queryKey: PRODUCTION_TASKS_KEY,
    queryFn: productionMockApi.getTasks,
  })
}

export function useProductionProgressUpdatesMock() {
  return useQuery({
    queryKey: PRODUCTION_PROGRESS_UPDATES_KEY,
    queryFn: productionMockApi.getProgressUpdates,
  })
}

export function useWeeklyPlanMachinesMock() {
  return useQuery({
    queryKey: WEEKLY_PLAN_MACHINES_KEY,
    queryFn: productionMockApi.getWeeklyPlanMachines,
  })
}
