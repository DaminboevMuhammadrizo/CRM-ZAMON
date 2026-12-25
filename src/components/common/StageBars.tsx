import { t } from '@/i18n'
import { formatMoney, formatNumber } from '@/lib/utils'
import type { LeadStatus } from '@/types'

/** Leads in every stage, in pipeline order. */
export function StageBars({ statuses }: { statuses: LeadStatus[] }) {
  if (statuses.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{t.dashboard.noStages}</p>
  const counts = statuses.map((status) => status.leadCount ?? 0)
  const max = Math.max(...counts, 1)
  const total = counts.reduce((sum, count) => sum + count, 0)

  return (
    <ul className="space-y-4">
      {statuses.map((status) => {
        const count = status.leadCount ?? 0
        const share = total ? Math.round((count / total) * 100) : 0
        return (
          <li key={status.id} className="text-sm">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate" title={status.name}>
                {status.name}
              </span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {!!status.leadBudjet && <span className="mr-3 hidden text-xs sm:inline">{formatMoney(status.leadBudjet)}</span>}
                <span className="font-semibold text-foreground">{formatNumber(count)}</span>
                <span className="ml-1.5 inline-block w-9 text-right text-xs">{share}%</span>
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-muted">
              <div
                className="h-full rounded-r-[4px] rounded-l-full bg-primary dark:ring-1 dark:ring-white/15"
                style={{ width: `${(count / max) * 100}%`, backgroundColor: status.color ?? undefined }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
