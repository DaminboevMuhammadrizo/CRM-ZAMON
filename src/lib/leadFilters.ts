/** The filter form as typed. Empty strings are conditions that are not set. */
export const emptyFilters = {
  statusId: '',
  leadSourceId: '',
  assignedUserId: '',
  moodId: '',
  visitorId: '',
  tag: '',
  adress: '',
  budjetFrom: '',
  budjetTo: '',
  createdFrom: '',
  createdTo: '',
  birthDateFrom: '',
  birthDateTo: '',
  descriptionText: '',
  descriptionDateFrom: '',
  descriptionDateTo: '',
}

export type LeadFilters = typeof emptyFilters
export type LeadSearchParams = Partial<LeadFilters> & { search?: string }

/** A `date` input value `daysAgo` days back, in the person's own time zone. */
export function dayValue(daysAgo = 0): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString()
export const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`).toISOString()

/** Only the conditions that are set, in the form the search endpoint expects. */
export function toSearchParams(filters: LeadFilters): LeadSearchParams {
  const params: LeadSearchParams = {}
  for (const [key, raw] of Object.entries(filters) as [keyof LeadFilters, string][]) {
    const value = raw.trim()
    if (!value) continue
    if (key === 'budjetFrom' || key === 'budjetTo') params[key] = value.replace(/\D/g, '')
    // Moments are stored exactly, so a day has to be sent as its first and last moment.
    else if (key === 'createdFrom' || key === 'descriptionDateFrom') params[key] = startOfDay(value)
    else if (key === 'createdTo' || key === 'descriptionDateTo') params[key] = endOfDay(value)
    else params[key] = value
  }
  return params
}

export const countFilters = (filters: LeadFilters) => Object.values(filters).filter((value) => value.trim()).length
