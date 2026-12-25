import { t } from '@/i18n'
import type { LeadDetail } from '@/types'

export interface Detail {
  id: number
  name: string
  value: string
}

const toText = (value: unknown) => (value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value))

const toObject = (details: LeadDetail['otherDetails']) =>
  details && typeof details === 'object' && !Array.isArray(details) ? details : {}

export const toDetails = (lead: LeadDetail): Detail[] =>
  Object.entries(toObject(lead.otherDetails)).map(([name, value], id) => ({ id, name, value: toText(value) }))

const isBlank = ({ name, value }: Detail) => !name.trim() && !value.trim()

export function findProblem(details: Detail[]): string | undefined {
  const names = details.filter((detail) => !isBlank(detail)).map(({ name }) => name.trim())
  if (names.includes('')) return t.lead.otherNoName
  const repeated = names.find((name, index) => names.indexOf(name) !== index)
  return repeated === undefined ? undefined : t.lead.otherDuplicate(repeated)
}

/** Values that were not touched keep their type: a number that came from a form stays a number. */
export function toOtherDetails(details: Detail[], lead: LeadDetail): Record<string, unknown> {
  const saved = toObject(lead.otherDetails)
  return Object.fromEntries(
    details
      .filter((detail) => !isBlank(detail))
      .map(({ name, value }) => {
        const key = name.trim()
        return [key, key in saved && toText(saved[key]) === value ? saved[key] : value.trim()]
      })
  )
}
