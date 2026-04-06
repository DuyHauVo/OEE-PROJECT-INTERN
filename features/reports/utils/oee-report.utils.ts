// Pure helper functions for OEE report — no React/hooks

export function oeeAssessmentLabel(oee: number): string {
  if (oee >= 85) return 'Xuất sắc'
  if (oee >= 70) return 'Trung bình'
  return 'Cần cải thiện'
}

export function availabilityTier(a: number) {
  if (a >= 88) return { text: 'Tốt', className: 'text-green-600' }
  if (a >= 75) return { text: 'Bình thường', className: 'text-yellow-600' }
  return { text: 'Cần cải thiện', className: 'text-red-600' }
}

export function performanceTier(p: number) {
  if (p >= 88) return { text: 'Tốt', className: 'text-green-600' }
  if (p >= 75) return { text: 'Bình thường', className: 'text-yellow-600' }
  return { text: 'Cần cải thiện', className: 'text-red-600' }
}

export function qualityTier(q: number) {
  if (q >= 97) return { text: 'Xuất sắc', className: 'text-green-600' }
  if (q >= 94) return { text: 'Tốt', className: 'text-green-600' }
  return { text: 'Cần cải thiện', className: 'text-amber-600' }
}

export function trendLine(delta: number): {
  arrow: string
  className: string
  body: string
} {
  const abs = Math.abs(delta).toFixed(1)
  if (delta > 0)
    return {
      arrow: '▲',
      className: 'text-green-600',
      body: `+${abs}% so với kỳ liền trước`,
    }
  if (delta < 0)
    return {
      arrow: '▼',
      className: 'text-red-600',
      body: `${abs}% so với kỳ liền trước`,
    }
  return {
    arrow: '—',
    className: 'text-slate-500',
    body: 'Không đổi so với kỳ liền trước',
  }
}
