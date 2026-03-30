import type { StoppageReason } from '@/lib/types'

/** Reasons applicable during production: ACTIVE and (ALL scope or assetIds contains assetId). */
export function filterStoppageReasonsForAsset(
  reasons: StoppageReason[],
  assetId: string | undefined,
): StoppageReason[] {
  if (!assetId) return reasons.filter((r) => r.status === 'active')
  return reasons.filter(
    (r) =>
      r.status === 'active' &&
      (r.assetApplyScope === 'ALL' || r.assetIds.includes(assetId)),
  )
}
