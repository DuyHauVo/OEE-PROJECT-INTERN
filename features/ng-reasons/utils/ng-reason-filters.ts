import type { NGReason } from '@/lib/types'

/** Active reasons applicable when recording NG for a product. */
export function filterNgReasonsForProduct(
  reasons: NGReason[],
  productId: string | undefined,
): NGReason[] {
  if (!productId) return reasons.filter((r) => r.status === 'active')
  return reasons.filter(
    (r) =>
      r.status === 'active' &&
      (r.productApplyScope === 'ALL' || r.productIds.includes(productId)),
  )
}
