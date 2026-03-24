import { apiClient } from './client'
import type { WorkShift, WorkSchedule, ProductionTask } from '../types'

export interface CreateTaskDto extends Partial<ProductionTask> {}

export const productionApi = {
  // Tasks
  getTasks: (params?: any) => 
    apiClient.get<ProductionTask[]>('/productiontask', { params }).then(res => res.data),

  getDashboardStats: () =>
    apiClient.get<any[]>('/productiontask/dashboard-stats').then(res => res.data),
    
  getTaskById: (id: string) => 
    apiClient.get<ProductionTask>(`/productiontask/${id}`).then(res => res.data),

  createTask: (dto: Partial<ProductionTask>) => 
    apiClient.post<ProductionTask>('/productiontask', dto).then(res => res.data),
  
  updateTask: (id: string, dto: Partial<ProductionTask>) => 
    apiClient.put<ProductionTask>(`/productiontask/${id}`, dto).then(res => res.data),
  
  deleteTask: (id: string) => 
    apiClient.delete(`/productiontask/${id}`),

  pauseTask: (id: string, data: { reason: string; note: string }) =>
    apiClient.post<ProductionTask>(`/productiontask/${id}/pause`, data).then(res => res.data),

  resumeTask: (id: string) =>
    apiClient.post<ProductionTask>(`/productiontask/${id}/resume`).then(res => res.data),

  // Shifts
  getShifts: () => 
    apiClient.get<WorkShift[]>('/workShifts').then(res => res.data),
  
  createShift: (dto: Partial<WorkShift>) => 
    apiClient.post<WorkShift>('/workShifts', dto).then(res => res.data),
  
  updateShift: (id: string, dto: Partial<WorkShift>) => 
    apiClient.put<WorkShift>(`/workShifts/${id}`, dto).then(res => res.data),
  
  deleteShift: (id: string) => 
    apiClient.delete(`/workShifts/${id}`),

  // Schedules
  getSchedules: () => 
    apiClient.get<WorkSchedule[]>('/work-schedules').then(res => res.data),
  
  createSchedule: (dto: Partial<WorkSchedule>) => 
    apiClient.post<WorkSchedule>('/work-schedules', dto).then(res => res.data),
  
  updateSchedule: (id: string, dto: Partial<WorkSchedule>) => 
    apiClient.put<WorkSchedule>(`/work-schedules/${id}`, dto).then(res => res.data),
  
  deleteSchedule: (id: string) => 
    apiClient.delete(`/work-schedules/${id}`),

  // Employees
  getEmployees: () => 
    apiClient.get<any[]>('/employees').then(res => res.data),
}

export default productionApi;
