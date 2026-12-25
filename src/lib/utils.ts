import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { language, t } from '@/i18n'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Intl formatters are expensive to construct, so they are created once.
// Grouping with spaces and day.month.year read the same in all three languages.
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const compactFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })

export const formatNumber = (value: number) => numberFormat.format(value)
const decimalFormat = new Intl.NumberFormat(language === 'en' ? 'en' : 'ru-RU', { maximumFractionDigits: 1 })
export const formatDecimal = (value: number) => decimalFormat.format(value)
export const formatMoney = (value: number) => `${formatNumber(value)} ${t.currency}`

/** 1 250 000 000 becomes 1,3 mlrd. For figures where the size matters more than every digit. */
export function formatCompact(value: number): string {
  if (Math.abs(value) >= 1e9) return `${compactFormat.format(value / 1e9)} ${t.billion}`
  if (Math.abs(value) >= 1e6) return `${compactFormat.format(value / 1e6)} ${t.million}`
  return formatNumber(value)
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

export const formatTime = (value: string) => timeFormat.format(new Date(value))

export const fullName = (person: { firstName: string | null; lastName: string | null }) =>
  `${person.firstName} ${person.lastName ?? ''}`.trim()

/** The server keeps numbers both with and without the plus sign. */
export function formatPhone(phone: string): string {
  const match = /^\+?998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone.replace(/[\s()-]/g, ''))
  return match ? `+998 ${match.slice(1).join(' ')}` : phone
}

/** Whole calendar days from today: 0 is today, negative is in the past. */
export function daysFromToday(value: string): number {
  const date = new Date(value)
  const today = new Date()
  const day = (item: Date) => Date.UTC(item.getFullYear(), item.getMonth(), item.getDate())
  return Math.round((day(date) - day(today)) / 86_400_000)
}

/** The opposite of daysFromToday: -1 gives yesterday. */
export function dayFromToday(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

export function formatDay(value: string): string {
  const days = daysFromToday(value)
  if (days === 0) return t.today
  if (days === 1) return t.tomorrow
  if (days === -1) return t.yesterday
  return formatDate(value)
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}
