'use client'

import { useQuery } from '@tanstack/react-query'
import { ngReasonsApi } from '@/features/ng-reasons/api/ng-reasons.api'

export const NG_REASONS_QUERY_KEY = ['ng-reasons'] as const

export function useNgReasons() {
  return useQuery({
    queryKey: NG_REASONS_QUERY_KEY,
    queryFn: ngReasonsApi.getAll,
  })
}
