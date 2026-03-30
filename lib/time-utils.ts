/**
 * 24-hour clock strings as HH:mm (two-digit hour and minute).
 * Use for validation before API submit or after normalizing user input.
 */
export const HH_MM_24 = /^\d{2}:\d{2}$/

/**
 * Clamp user-typed time to HH:mm in 24h (for text fields; avoids native time AM/PM UI).
 * Expects a single "H:mm" or "HH:mm" segment; returns trimmed invalid-looking input unchanged.
 */
export function normalizeHHmm24(raw: string): string {
  const t = raw.trim()
  if (!t) return ''
  const m = /^(\d{1,2}):(\d{2})$/.exec(t)
  if (!m) return t
  let h = parseInt(m[1], 10)
  if (h > 23) h = 23
  if (h < 0) h = 0
  const mi = parseInt(m[2], 10)
  const clampedMin = Number.isNaN(mi) ? 0 : Math.min(59, Math.max(0, mi))
  return `${String(h).padStart(2, '0')}:${String(clampedMin).padStart(2, '0')}`
}

/**
 * Parse values from API or loose strings (HH:mm:ss, ISO datetime, etc.) to HH:mm for 24h display inputs.
 */
export function toHHmm24FromUnknown(raw: string | undefined | null): string {
  if (raw == null || String(raw).trim() === '') return ''
  const s = String(raw).trim()
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s)
  if (m) {
    const hh = String(Math.min(23, Math.max(0, parseInt(m[1], 10)))).padStart(2, '0')
    return `${hh}:${m[2]}`
  }
  const d = new Date(s)
  if (!Number.isNaN(d.getTime())) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  return ''
}
