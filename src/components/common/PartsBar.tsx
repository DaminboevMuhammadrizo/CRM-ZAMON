import { cn, formatNumber } from '@/lib/utils'

interface PartsBarProps {
  parts: { label: string; value: number; color: string }[]
}

/** One bar split into named parts, with the figures below it. */
export function PartsBar({ parts }: PartsBarProps) {
  const total = parts.reduce((sum, { value }) => sum + value, 0)
  return (
    <>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {parts.map(({ label, value, color }) => value > 0 && <div key={label} className={color} style={{ flexGrow: value }} />)}
      </div>
      <dl className={cn('mt-4 grid gap-3 text-sm', parts.length > 3 ? 'grid-cols-2' : 'grid-cols-3')}>
        {parts.map(({ label, value, color }) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className={cn('h-2.5 w-2.5 shrink-0 rounded-sm', color)} aria-hidden="true" />
              {label}
            </dt>
            <dd className="mt-0.5 text-lg font-semibold">
              {formatNumber(value)}{' '}
              <span className="text-xs font-normal text-muted-foreground">{total ? Math.round((value / total) * 100) : 0}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
