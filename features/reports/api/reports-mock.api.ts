import type { MachineOEE, ProductionReport } from '@/lib/types'
import { machineOEEData, productionReports } from '@/features/mock-data'

export const reportsMockApi = {
  getProductionReports: async (): Promise<ProductionReport[]> => productionReports,
  getMachineOEE: async (): Promise<MachineOEE[]> => machineOEEData,
}
