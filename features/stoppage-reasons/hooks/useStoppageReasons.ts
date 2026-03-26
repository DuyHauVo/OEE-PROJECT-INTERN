'use client'

import { useQuery } from '@tanstack/react-query'
import { stoppageReasonsApi } from '@/features/stoppage-reasons/api/stoppage-reasons.api'

export const STOPPAGE_REASONS_QUERY_KEY = ['stoppage-reasons'] as const

export function useStoppageReasons() {
  return useQuery({
    queryKey: STOPPAGE_REASONS_QUERY_KEY,
    queryFn: stoppageReasonsApi.getAll,
  })
}
