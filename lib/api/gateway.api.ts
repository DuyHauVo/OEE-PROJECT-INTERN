import { apiClient } from './client';
import { Gateway } from '../types';

export interface CreateGatewayDto {
  gatewayId: string;
  gatewayName: string;
  areaName?: string;
  protocol?: string;
  description?: string;
  accessToken?: string;
  entityGroupId?: string;
  entityGroupIds?: string;
  tbDeviceId?: string;
}

export const gatewayApi = {
  // Get all gateways
  getAll: async (): Promise<Gateway[]> => {
    const { data } = await apiClient.get<Gateway[]>('/gateways');
    return data;
  },

  // Create gateway using the specialized with-credentials endpoint
  create: async (dto: CreateGatewayDto): Promise<Gateway> => {
    // Construct query parameters
    const qs = new URLSearchParams();
    if (dto.accessToken) qs.set('accessToken', dto.accessToken);
    if (dto.entityGroupIds) qs.set('entityGroupIds', dto.entityGroupIds);
    else if (dto.entityGroupId) qs.set('entityGroupId', dto.entityGroupId);

    const { data } = await apiClient.post<Gateway>(
      `/device-with-credentials?${qs.toString()}`,
      {
        gatewayId: dto.gatewayId,
        gatewayName: dto.gatewayName,
        areaName: dto.areaName || 'System',
        protocol: dto.protocol || 'MQTT',
        description: dto.description,
        tbDeviceId: dto.tbDeviceId
      }
    );
    return data;
  },

  // Delete gateway using the unified device endpoint
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/device/${id}`);
  },

  // Get ThingsBoard groups
  getGroups: async (): Promise<any[]> => {
    const { data } = await apiClient.get<any>('/gateways/groups');
    // Normalize: backend may return array directly or wrapped in {data: [...]}
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.data)) return data.data;
    if (data && Array.isArray(data.groups)) return data.groups;
    return [];
  },

  // Get Gateway Attributes from ThingsBoard
  getAttributes: async (id: string, keys?: string[]): Promise<any[]> => {
    let url = `/gateways/${id}/attributes`;
    if (keys && keys.length > 0) {
      url += `?keys=${keys.join(',')}`;
    }
    const { data } = await apiClient.get<any[]>(url);
    return data;
  }
};

export default gatewayApi;
