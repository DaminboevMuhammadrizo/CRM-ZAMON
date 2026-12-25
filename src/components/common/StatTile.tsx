import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Failed, type PanelQuery } from './Panel'

const TONES = {
  primary: 'bg-primary/12 text-primary',
  success: 'bg-success/12 text-success',
  destructive: 'bg-destructive/12 text-destructive',
  warning: 'bg-warning/12 text-warning',
}

interface StatTileProps {
  label: string
  value?: string
  note?: string
  icon: LucideIcon
  tone?: keyof typeof TONES
  query: PanelQuery
}

export function StatTile({ label, value = '—', note, icon: Icon, tone = 'primary', query }: StatTileProps) {
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm text-muted-foreground">{label}</h3>
        <span className={cn('hidden rounded-lg p-2 sm:block', TONES[tone])} aria-hidden="true">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {query.error && !query.data ? (
        <Failed query={query} />
      ) : (
        <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-50')}>
          <p className="mt-1 text-2xl font-semibold tracking-tight break-words sm:text-3xl">{value}</p>
          <p className="mt-1 min-h-4 text-xs text-muted-foreground">{note}</p>
        </div>
      )}
    </div>
  )
}
