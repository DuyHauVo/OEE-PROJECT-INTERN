import { apiClient } from './client'

export interface NgStatisticsResponse {
  totalNG: number;
  ngRate: number;
  totalProduction: number;
  topMachine: {
    name: string;
    count: number;
    rate: number;
  };
  topReason: {
    name: string;
    count: number;
    percentage: number;
  };
  dailyData: Array<{
    date: string;
    count: number;
  }>;
  reasonBreakdown: Array<{
    name: string;
    count: number;
    percentage: number;
    color: string;
  }>;
  ngTrend: number;
  rateTrend: number;
}

export const ngDefectApi = {
  getNgStatistics: (params: { fromDate?: string; toDate?: string; productId?: string }) =>
    apiClient.get<NgStatisticsResponse>('/production-defects/statistics', { params }).then(res => res.data),
}

export default ngDefectApi;
