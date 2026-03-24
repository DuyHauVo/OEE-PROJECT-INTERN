'use client'

import React, { createContext, useState, useCallback, ReactNode, useContext } from 'react'
import { ProductionAssignment } from '@/lib/types'
import { productionAssignments as initialAssignments } from '@/lib/mock-data'

export interface ProductionMetrics {
  availability: number
  performance: number
  quality: number
  oee: number
  runningTime: number
  totalTime: number
}

export interface NGEntry {
  id: string
  timestamp: string
  quantity: number
  reason: string
}

export interface StoppageEntry {
  id: string
  timestamp: string
  interval: string
  reason: string
}

export interface TaskProductionData {
  taskId: string
  cumulativeQuantity: number
  ngQuantity: number
  metrics: ProductionMetrics
  ngEntries: NGEntry[]
  stoppageEntries: StoppageEntry[]
  updatedAt: string
}

export interface TasksContextType {
  tasks: ProductionAssignment[]
  productionData: Map<string, TaskProductionData>
  addTask: (task: Omit<ProductionAssignment, 'id'> & { id?: string }) => void
  updateTask: (id: string, updates: Partial<ProductionAssignment>) => void
  deleteTask: (id: string) => void
  getTasks: () => ProductionAssignment[]
  getTaskById: (id: string) => ProductionAssignment | undefined
  updateProductionData: (taskId: string, data: Partial<TaskProductionData>) => void
  getProductionData: (taskId: string) => TaskProductionData | undefined
}

export const TasksContext = createContext<TasksContextType | undefined>(undefined)

interface TasksProviderProps {
  children: ReactNode
}

export function TasksProvider({ children }: TasksProviderProps) {
  const [tasks, setTasks] = useState<ProductionAssignment[]>(
    initialAssignments as ProductionAssignment[]
  )
  const [productionData, setProductionData] = useState<Map<string, TaskProductionData>>(new Map())

  const addTask = useCallback((task: Omit<ProductionAssignment, 'id'> & { id?: string }) => {
    const newTask: ProductionAssignment = {
      ...task,
      id: task.id || `TASK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending' as const,
    }
    setTasks((prev) => [...prev, newTask])
  }, [])

  const updateTask = useCallback((id: string, updates: Partial<ProductionAssignment>) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, ...updates } : task))
    )
  }, [])

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
    setProductionData((prev) => {
      const newData = new Map(prev)
      newData.delete(id)
      return newData
    })
  }, [])

  const getTasks = useCallback(() => tasks, [tasks])

  const getTaskById = useCallback(
    (id: string) => tasks.find((task) => task.id === id),
    [tasks]
  )

  const updateProductionData = useCallback((taskId: string, data: Partial<TaskProductionData>) => {
    setProductionData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(taskId) || {
        taskId,
        cumulativeQuantity: 0,
        ngQuantity: 0,
        metrics: { availability: 0, performance: 0, quality: 0, oee: 0, runningTime: 0, totalTime: 0 },
        ngEntries: [],
        stoppageEntries: [],
        updatedAt: new Date().toISOString(),
      }
      newData.set(taskId, { ...existing, ...data, updatedAt: new Date().toISOString() })
      return newData
    })
  }, [])

  const getProductionData = useCallback(
    (taskId: string) => productionData.get(taskId),
    [productionData]
  )

  const value: TasksContextType = {
    tasks,
    productionData,
    addTask,
    updateTask,
    deleteTask,
    getTasks,
    getTaskById,
    updateProductionData,
    getProductionData,
  }

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasksContext(): TasksContextType {
  const context = useContext(TasksContext)
  if (context === undefined) {
    throw new Error('useTasksContext must be used within a TasksProvider')
  }
  return context
}
