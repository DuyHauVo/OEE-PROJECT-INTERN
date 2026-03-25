'use client'

import React, { ReactNode, useEffect } from 'react'
import { useProductionStore } from '@/lib/store/production-store'
import { productionTasks, productionProgressUpdates as initialProgressLogs } from '@/lib/mock-data'

interface ProductionProviderProps {
  children: ReactNode
}

export function ProductionProvider({ children }: ProductionProviderProps) {
  const { assignmentTasks, progressLogs } = useProductionStore()

  // Initialize store with mock data on first load
  useEffect(() => {
    // Only initialize if store is empty
    if (assignmentTasks.length === 0 && progressLogs.length === 0) {
      // Load initial tasks
      productionTasks.forEach((task) => {
        useProductionStore.setState((state) => ({
          assignmentTasks: [
            ...state.assignmentTasks,
            {
              ...task,
              status: task.status as any,
            },
          ],
        }))
      })

      // Load initial progress logs
      useProductionStore.setState({
        progressLogs: initialProgressLogs,
      })
    }
  }, [assignmentTasks.length, progressLogs.length])

  return <>{children}</>
}
