import { apiClient } from './client';
import { Downtime } from '../types';

export const downtimeApi = {
  // Lấy danh sách downtime theo bộ lọc
  getDowntimes: async (params: { key?: string; startDate: string; endDate: string }): Promise<Downtime[]> => {
    const { data } = await apiClient.get<Downtime[]>('/downtime', { params });
    return data;
  },

  // Tạo downtime mới
  create: async (dto: Partial<Downtime>): Promise<Downtime> => {
    const { data } = await apiClient.post<Downtime>('/downtime', dto);
    return data;
  },

  // Cập nhật downtime
  update: async (id: string, dto: Partial<Downtime>): Promise<Downtime> => {
    const { data } = await apiClient.put<Downtime>(`/downtime/${id}`, dto);
    return data;
  },

  // Xóa downtime
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/downtime/${id}`);
  }
};

export default downtimeApi;
