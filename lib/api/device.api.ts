import { apiClient } from './client';
import { Device, Gateway } from '../types';

export interface DeviceVariable {
  _id?: string;
  deviceId: string;
  oeeVariable: string;
  tbKey: string;
  dataType: 'String' | 'Integer' | 'Float' | 'Boolean';
  unit: string;
  description?: string;
}

export interface CreateDeviceDto {
  key: string;
  deviceName: string;
  areaName: string;
  lineName?: string;
  purchaseDate: string;
  model?: string;
  technicalSpecifications?: string;
  status: 'active' | 'inactive';
  tbDeviceId?: string;
  gatewayId?: string;
}

export const deviceApi = {
  // Get all devices (machines)
  getAll: async (): Promise<Device[]> => {
    const { data } = await apiClient.get<Device[]>('/device');
    return data;
  },

  // Get device by ID
  getById: async (id: string): Promise<Device> => {
    const { data } = await apiClient.get<Device>(`/device/${id}`);
    return data;
  },

  // Create machine
  create: async (dto: CreateDeviceDto): Promise<Device> => {
    const { data } = await apiClient.post<Device>('/device', dto);
    return data;
  },

  // Update machine
  update: async (id: string, dto: Partial<CreateDeviceDto>): Promise<Device> => {
    const { data } = await apiClient.put<Device>(`/device/${id}`, dto);
    return data;
  },

  // Delete machine (unified endpoint)
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/device/${id}`);
  },

  // IoT Mapping / Device Variables
  getVariables: async (deviceId: string): Promise<DeviceVariable[]> => {
    const { data } = await apiClient.get<DeviceVariable[]>(`/device-variables/${deviceId}`);
    return data;
  },

  updateVariables: async (deviceId: string, variables: any[]): Promise<DeviceVariable[]> => {
    const { data } = await apiClient.post<DeviceVariable[]>(`/device-variables/${deviceId}/bulk`, variables);
    return data;
  }
};

export const gatewayApi = {
  getAll: async (): Promise<Gateway[]> => {
    const { data } = await apiClient.get<Gateway[]>('/gateways');
    return data;
  }
};

export default deviceApi;
