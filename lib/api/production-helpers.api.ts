import { productionApi } from '@/lib/api/production.api';
import { deviceApi } from '@/lib/api/device.api';
import type { ProductionTask, Device } from '@/lib/types';

export const getProductionTasks = async (): Promise<ProductionTask[]> => {
  return productionApi.getTasks();
};

export const updateProductionTask = async (id: string, dto: Partial<ProductionTask>): Promise<ProductionTask> => {
  return productionApi.updateTask(id, dto);
};

export const getProductionTaskById = async (id: string): Promise<ProductionTask> => {
  return productionApi.getTaskById(id);
};

export const getDevices = async (): Promise<Device[]> => {
  return deviceApi.getAll();
};

export type { ProductionTask, Device };
