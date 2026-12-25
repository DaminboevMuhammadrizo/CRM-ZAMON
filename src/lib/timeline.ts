import type { DayRange } from '@/hooks/useAnalytics'
import type { ChartPoint } from '@/components/common/TrendChart'

const DAY = 86_400_000
/** Longer periods are shown by month; daily points would be too dense to read. */
const MAX_DAILY_POINTS = 92

const pad = (value: number) => String(value).padStart(2, '0')

/** Turns counts by UTC minute into one point per hour, day or month, without gaps. */
export function toTimeline(counts: Record<string, number>, range: DayRange): ChartPoint[] {
  const moments = Object.entries(counts).map(([minute, count]) => ({ at: new Date(`${minute}:00Z`), count }))
  const first = range.from
    ? new Date(`${range.from}T00:00:00`)
    : new Date(Math.min(...moments.map(({ at }) => at.getTime()), Date.now()))
  const last = range.to ? new Date(`${range.to}T00:00:00`) : new Date()
  const days = Math.round((last.getTime() - first.getTime()) / DAY)
  const unit = days < 1 ? 'hour' : days <= MAX_DAILY_POINTS ? 'day' : 'month'

  const totals = new Map<string, number>()
  const keyOf = (date: Date) =>
    unit === 'hour'
      ? `${pad(date.getHours())}:00`
      : unit === 'day'
        ? `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
        : `${pad(date.getMonth() + 1)}.${date.getFullYear()}`

  if (unit === 'hour') for (let hour = 0; hour < 24; hour++) totals.set(`${pad(hour)}:00`, 0)
  else {
    const cursor = new Date(first.getFullYear(), first.getMonth(), unit === 'day' ? first.getDate() : 1)
    while (cursor <= last) {
      totals.set(keyOf(cursor), 0)
      if (unit === 'day') cursor.setDate(cursor.getDate() + 1)
      else cursor.setMonth(cursor.getMonth() + 1)
    }
  }
  for (const { at, count } of moments) {
    const key = keyOf(at)
    if (totals.has(key)) totals.set(key, totals.get(key)! + count)
  }
  return [...totals].map(([title, value]) => ({ title, label: unit === 'day' ? title.slice(0, 5) : title, value }))
}
