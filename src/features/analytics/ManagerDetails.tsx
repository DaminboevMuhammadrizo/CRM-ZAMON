import * as React from 'react'
import { PartsBar } from '@/components/common/PartsBar'
import { Segmented } from '@/components/common/Segmented'
import { TrendChart } from '@/components/common/TrendChart'
import { t } from '@/i18n'
import { toTimeline } from '@/lib/timeline'
import { formatDate, formatDecimal, formatNumber, formatTime } from '@/lib/utils'
import type { ManagerDetail } from '@/types'
import { ActivityBadge } from './ActivityBadge'

type Metric = keyof typeof t.managers.metrics
const metricOptions = (Object.keys(t.managers.metrics) as Metric[]).map((value) => ({ value, label: t.managers.metrics[value] }))

/** Everything about one sales manager. */
export function ManagerDetails({ detail }: { detail: ManagerDetail }) {
  const { data: manager, period, totalManagers } = detail
  const { leads, contacts, tasks, activity, daily } = manager
  const [metric, setMetric] = React.useState<Metric>('contacts')

  const figures: [label: string, value: string, note?: string][] = [
    [t.managers.place, t.managers.placeOf(manager.rank, totalManagers), t.managers.scoreNote(formatDecimal(manager.score))],
    [t.analytics.conversion, `${formatDecimal(leads.conversion)}%`, t.managers.wonOf(leads.success, leads.total)],
    [t.managers.contactsPerDay, formatDecimal(contacts.avgPerDay), t.managers.uniqueLeads(contacts.uniqueLeads)],
    [t.managers.tasksPerDay, formatDecimal(tasks.avgFinishedPerDay), t.managers.finishedTotal(tasks.finished)],
    [t.managers.completion, `${formatDecimal(tasks.completionRate)}%`, t.managers.missedCount(tasks.missed)],
    [t.managers.overdueNow, formatNumber(tasks.overdueNow), t.managers.openCount(tasks.openNow)],
  ]

  const from = period.from ?? daily[0]?.date
  // The server counts days in Tashkent time: 07:00 UTC is noon there, so no time zone nearby shifts the day.
  const points = from
    ? toTimeline(Object.fromEntries(daily.map((day) => [`${day.date}T07:00`, day[metric]])), { from, to: period.to })
    : []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <ActivityBadge activity={activity} />
        <span className="text-muted-foreground">
          {t.managers.activeDays(activity.activeDays, activity.totalDays)}
          {activity.lastActivityAt &&
            `. ${t.managers.lastActivity}: ${formatDate(activity.lastActivityAt)}, ${formatTime(activity.lastActivityAt)}`}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {figures.map(([label, value, note]) => (
          <div key={label} className="rounded-lg bg-field p-3.5">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>

      {/* A single day has nothing to compare. */}
      {points.length > 0 && from !== period.to && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">{t.managers.daily}</h3>
            <Segmented label={t.managers.daily} options={metricOptions} value={metric} onChange={setMetric} />
          </div>
          <TrendChart name={t.managers.metrics[metric]} axisName={t.analytics.day} kind="bars" points={points} />
        </section>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="mb-3 font-semibold">{t.managers.leads(leads.total)}</h3>
          <PartsBar
            parts={[
              { label: t.managers.success, value: leads.success, color: 'bg-success' },
              { label: t.managers.inProgress, value: leads.inProgress, color: 'bg-primary' },
              { label: t.managers.new, value: leads.new, color: 'bg-warning' },
              { label: t.managers.canceled, value: leads.canceled, color: 'bg-destructive' },
            ]}
          />
        </section>
        <section>
          <h3 className="mb-3 font-semibold">{t.managers.tasks(tasks.planned)}</h3>
          <PartsBar
            parts={[
              { label: t.managers.done, value: tasks.done, color: 'bg-success' },
              { label: t.managers.pending, value: tasks.pending, color: 'bg-primary' },
              { label: t.managers.missed, value: tasks.missed, color: 'bg-destructive' },
              { label: t.managers.canceledTasks, value: tasks.canceled, color: 'bg-muted-foreground' },
            ]}
          />
        </section>
      </div>
      <p className="text-xs text-muted-foreground">{t.managers.note}</p>
    </div>
  )
}
