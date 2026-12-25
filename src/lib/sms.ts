/** One SMS holds 160 characters of the basic Latin set, or 70 as soon as anything else appears. */
export function measureSms(text: string): { length: number; max: number } {
  // oxlint-disable-next-line no-control-regex
  if (/[^\x00-\x7f]/.test(text)) return { length: text.length, max: 70 }
  // These take two places.
  return { length: text.length + (text.match(/[\\^{}[\]~|]/g)?.length ?? 0), max: 160 }
}
