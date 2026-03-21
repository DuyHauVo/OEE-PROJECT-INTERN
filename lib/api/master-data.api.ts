import { apiClient } from './client';
import { ProductionArea, Product, StoppageReason, NGReason } from '../types';

export const masterDataApi = {
  // Areas
  getAreas: () => apiClient.get<ProductionArea[]>('/areas').then(res => res.data),
  deleteAllAreas: () => apiClient.delete('/areas'),
  createArea: (dto: Partial<ProductionArea>) => apiClient.post<ProductionArea>('/areas', dto).then(res => res.data),
  updateArea: async (id: string, dto: Partial<ProductionArea>): Promise<ProductionArea> => {
    const { data } = await apiClient.put<ProductionArea>(`/areas/${id}`, dto);
    return data;
  },
  deleteArea: async (id: string): Promise<void> => {
    await apiClient.delete(`/areas/${id}`);
  },

  // Products
  getProducts: async (): Promise<Product[]> => {
    const { data } = await apiClient.get<Product[]>('/products');
    return data;
  },
  createProduct: async (dto: Partial<Product>): Promise<Product> => {
    const { data } = await apiClient.post<Product>('/products', dto);
    return data;
  },
  updateProduct: async (id: string, dto: Partial<Product>): Promise<Product> => {
    const { data } = await apiClient.put<Product>(`/products/${id}`, dto);
    return data;
  },
  deleteProduct: async (id: string): Promise<void> => {
    await apiClient.delete(`/products/${id}`);
  },

  // Stoppage Reasons
  getStoppageReasons: async (): Promise<StoppageReason[]> => {
    const { data } = await apiClient.get<StoppageReason[]>('/stoppage-reasons');
    return data;
  },
  createStoppageReason: async (dto: Partial<StoppageReason>): Promise<StoppageReason> => {
    const { data } = await apiClient.post<StoppageReason>('/stoppage-reasons', dto);
    return data;
  },
  updateStoppageReason: async (id: string, dto: Partial<StoppageReason>): Promise<StoppageReason> => {
    const { data } = await apiClient.put<StoppageReason>(`/stoppage-reasons/${id}`, dto);
    return data;
  },
  deleteStoppageReason: async (id: string): Promise<void> => {
    await apiClient.delete(`/stoppage-reasons/${id}`);
  },

  // NG Reasons
  getNGReasons: async (): Promise<NGReason[]> => {
    const { data } = await apiClient.get<NGReason[]>('/ng-reasons');
    return data;
  },
  createNGReason: async (dto: Partial<NGReason>): Promise<NGReason> => {
    const { data } = await apiClient.post<NGReason>('/ng-reasons', dto);
    return data;
  },
  updateNGReason: async (id: string, dto: Partial<NGReason>): Promise<NGReason> => {
    const { data } = await apiClient.put<NGReason>(`/ng-reasons/${id}`, dto);
    return data;
  },
  deleteNGReason: async (id: string): Promise<void> => {
    await apiClient.delete(`/ng-reasons/${id}`);
  }
};

export default masterDataApi;
