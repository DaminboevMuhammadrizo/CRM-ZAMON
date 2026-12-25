const DAY = 86_400_000
const KEY = 'prohome-visits'
const MAX_VISITS = 2000

/** When each lead was last opened on this device; the server does not keep it. */
let visits: Record<string, number> = {}
try {
  visits = JSON.parse(localStorage.getItem(KEY) ?? '{}')
} catch {
  // Unreadable or blocked storage: start with none.
}

export function rememberVisit(leadId: number) {
  visits[leadId] = Date.now()
  const entries = Object.entries(visits)
  if (entries.length > MAX_VISITS) visits = Object.fromEntries(entries.sort((a, b) => b[1] - a[1]).slice(0, MAX_VISITS))
  try {
    localStorage.setItem(KEY, JSON.stringify(visits))
  } catch {
    // Remembered until the page closes.
  }
}

/** Days since anyone took care of the lead: the given age, or less if it was opened here later. Null when unknown. */
export function getNeglect(leadId: number, days: number | null): number | null {
  const visit = visits[leadId]
  if (visit === undefined) return days
  const sinceVisit = Math.floor((Date.now() - visit) / DAY)
  return days === null ? sinceVisit : Math.min(days, sinceVisit)
}

/** 0 is no snow, 4 is the deepest. */
export function getSnowLevel(days: number | null): number {
  if (days === null) return 2
  return [2, 4, 8, 15].filter((limit) => days >= limit).length
}
