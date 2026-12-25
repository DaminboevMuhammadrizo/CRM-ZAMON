import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import { Loader } from './Loader'

export interface PanelQuery {
  data?: unknown
  error: unknown
  isPlaceholderData?: boolean
  refetch: () => unknown
}

interface PanelProps {
  title: string
  note?: string
  action?: ReactNode
  /** One failing block must not take the rest of the page down. */
  query?: PanelQuery
  className?: string
  children: ReactNode
}

/** A titled block of a dashboard. While its data reloads the old figures stay, dimmed. */
export function Panel({ title, note, action, query, className, children }: PanelProps) {
  return (
    <section className={cn('min-w-0 rounded-xl border bg-card p-5', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
        </div>
        {action}
      </div>
      {query && !query.data ? (
        query.error ? (
          <Failed query={query} />
        ) : (
          <Loader />
        )
      ) : (
        <div className={cn('transition-opacity', query?.isPlaceholderData && 'opacity-50')}>{children}</div>
      )}
    </section>
  )
}

export function Failed({ query }: { query: PanelQuery }) {
  return (
    <div className="space-y-2 text-sm text-muted-foreground">
      <p>{getErrorMessage(query.error)}</p>
      <Button variant="outline" size="sm" onClick={() => query.refetch()}>
        {t.retry}
      </Button>
    </div>
  )
}
