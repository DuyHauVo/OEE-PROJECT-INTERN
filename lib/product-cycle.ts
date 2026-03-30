/** Đồng bộ với ProductCyclesService — định mức SP/giờ chỉ từ chu kỳ chuẩn */
export function computeTargetPerHour(cycleTimeSec: number): number {
  const sec =
    Number.isFinite(cycleTimeSec) && cycleTimeSec >= 1 ? cycleTimeSec : 1
  return Math.max(1, Math.round(3600 / sec))
}

/** Quy đổi giá trị counter thô từ IoT → sản lượng (nhân hệ số chu kỳ sản phẩm). */
export function scaledQuantityFromCounter(
  rawCounter: number,
  quantityFactor: number,
): number {
  const raw = Number.isFinite(rawCounter) ? rawCounter : 0
  const factor =
    Number.isFinite(quantityFactor) && quantityFactor >= 0.01
      ? quantityFactor
      : 1
  return raw * factor
}
