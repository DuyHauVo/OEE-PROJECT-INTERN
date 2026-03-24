import { useQuery } from "@tanstack/react-query"
import { machineOperationsApi } from "@/lib/api/machine-operations.api"

export function useMachineRunningRate(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["machine-running-rate", startDate, endDate],
    queryFn: () => machineOperationsApi.getRunningRate(startDate, endDate),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}
