import { z } from 'zod'
import { t } from '@/i18n'

const isAmount = (value: string) => /^\d+$/.test(value)

export const optionalAmount = z
  .string()
  .trim()
  .refine((value) => value === '' || isAmount(value), t.errors.digits)

/** Digits with the country code, for example 998901234567. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '')
  return digits.length === 9 ? `998${digits}` : digits
}

// The same operator codes the server accepts.
const PHONE = /^998(50|90|91|93|94|95|97|98|99|20|77|33|88|70|55|87)\d{7}$/
export const isPhone = (value: string) => PHONE.test(normalizePhone(value))

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
/** What the server's file storage accepts for pictures. */
export const isUploadableImage = (file: File) =>
  ['image/jpeg', 'image/png'].includes(file.type) && file.size <= MAX_IMAGE_BYTES
