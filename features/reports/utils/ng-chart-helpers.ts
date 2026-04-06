/** Monday-start week label for a calendar day YYYY-MM-DD (local date parts). */
export function weekLabelFromYmd(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  if (!y || !m || !d) return ymd
  const local = new Date(y, m - 1, d)
  const day = local.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(local)
  monday.setDate(local.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = (x: Date) => `${x.getDate()}/${x.getMonth() + 1}`
  return `${fmt(monday)}–${fmt(sunday)}`
}

export function aggregateDailyToWeeks(
  rows: { ymd?: string; date: string; count: number }[],
): { date: string; count: number }[] {
  const map = new Map<string, { count: number; sortKey: string }>()
  for (const row of rows) {
    const ymd =
      row.ymd && /^\d{4}-\d{2}-\d{2}$/.test(row.ymd) ? row.ymd : row.date
    const label = /^\d{4}-\d{2}-\d{2}$/.test(ymd)
      ? weekLabelFromYmd(ymd)
      : ymd
    const sortKey = /^\d{4}-\d{2}-\d{2}$/.test(ymd) ? ymd : label
    const cur = map.get(label)
    if (!cur) {
      map.set(label, { count: row.count, sortKey })
    } else {
      cur.count += row.count
      if (sortKey < cur.sortKey) cur.sortKey = sortKey
    }
  }
  return [...map.entries()]
    .sort((a, b) => a[1].sortKey.localeCompare(b[1].sortKey))
    .map(([date, v]) => ({ date, count: v.count }))
}
