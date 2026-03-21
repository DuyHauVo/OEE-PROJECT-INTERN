import { productionApi } from './api/production.api';
import { deviceApi } from './api/device.api';
import type { ProductionTask, Device } from './types';

export const getProductionTasks = async (): Promise<ProductionTask[]> => {
  return productionApi.getTasks();
};

export const updateProductionTask = async (id: string, dto: Partial<ProductionTask>): Promise<ProductionTask> => {
  return productionApi.updateTask(id, dto);
};

export const getDevices = async (): Promise<Device[]> => {
  return deviceApi.getAll();
};

export type { ProductionTask, Device };
