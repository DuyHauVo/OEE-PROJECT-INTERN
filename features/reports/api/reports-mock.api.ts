import type { MachineOEE, NGStatistics, ProductionReport } from '@/lib/types'
import { machineOEEData, ngStatistics, productionReports } from '@/features/mock-data'

export const reportsMockApi = {
  getProductionReports: async (): Promise<ProductionReport[]> => productionReports,
  getMachineOEE: async (): Promise<MachineOEE[]> => machineOEEData,
  getNgStatistics: async (): Promise<NGStatistics> => ngStatistics,
}
