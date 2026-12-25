/** The same time of day, `daysAhead` days from today. */
export function moveToDay(taskDate: string, daysAhead: number): string {
  const time = new Date(taskDate)
  const date = new Date()
  date.setDate(date.getDate() + daysAhead)
  date.setHours(time.getHours(), time.getMinutes(), 0, 0)
  return date.toISOString()
}

/** The value a `datetime-local` input expects, in the person's own time zone. */
export function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
