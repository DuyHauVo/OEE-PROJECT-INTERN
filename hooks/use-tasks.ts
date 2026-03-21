'use client'

import { useContext } from 'react'
import { TasksContext, TasksContextType } from '@/contexts/tasks-context'

export function useTasksContext(): TasksContextType {
  const context = useContext(TasksContext)
  if (context === undefined) {
    throw new Error('useTasksContext must be used within a TasksProvider')
  }
  return context
}
