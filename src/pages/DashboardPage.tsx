import * as React from 'react'
import { CircleCheckBig, CircleX, ListChecks, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel } from '@/components/common/Panel'
import { ProjectGate } from '@/components/common/ProjectGate'
import { Segmented } from '@/components/common/Segmented'
import { StageBars } from '@/components/common/StageBars'
import { StatTile } from '@/components/common/StatTile'
import { TrendChart } from '@/components/common/TrendChart'
import { Page } from '@/components/layout'
import { useLeadTimeline } from '@/hooks/useAnalytics'
import { useCashflow, useCurrentProject, useLeadStatistics, useLeadStatuses, useOpenTasks } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { dayValue } from '@/lib/leadFilters'
import { toTimeline } from '@/lib/timeline'
import { cn, daysFromToday, formatCompact, formatDay, formatNumber, formatTime, fullName } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import type { Period, Task } from '@/types'

const PERIOD_DAYS: Record<Period, number> = { today: 1, week: 7, month: 30 }
const periodOptions = (Object.keys(PERIOD_DAYS) as Period[]).map((value) => ({ value, label: t.periods[value] }))
const UPCOMING = 5

const show = (value?: number) => (value === undefined ? undefined : formatNumber(value))
const linkClass = 'shrink-0 text-sm font-medium text-primary hover:underline'

export function DashboardPage() {
  const { project, projectId } = useCurrentProject()
  const user = useAuthStore((state) => state.user)
  const canSeePayments = user?.role !== 'SALESMANAGER'
  const [period, setPeriod] = React.useState<Period>('month')
  const range = { from: dayValue(PERIOD_DAYS[period] - 1), to: dayValue() }

  const statistics = useLeadStatistics(projectId, period)
  const timeline = useLeadTimeline(projectId, range)
  const statuses = useLeadStatuses(projectId)
  const openTasks = useOpenTasks(projectId)
  const cashflow = useCashflow(projectId, canSeePayments)

  const leads = statistics.data?.statsInPeriod
  const tasks = statistics.data?.tasksInPeriod
  const countTasks = (has: (days: number) => boolean) =>
    openTasks.data?.filter((task) => has(daysFromToday(task.taskDate))).length

  return (
    <Page title={t.nav.dashboard} actions={<Segmented label={t.periods.label} options={periodOptions} value={period} onChange={setPeriod} />}>
      <ProjectGate>
        <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-2xl bg-linear-to-r from-[hsl(var(--sidebar))] to-[color-mix(in_oklab,var(--color-primary),black_42%)] p-6 text-white sm:p-7">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight">{t.dashboard.hello(user?.fullName || user?.email || '')}</h2>
            <p className="mt-1 text-white/80">{t.dashboard.summary}</p>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            <HeroFigure label={t.dashboard.leadsToday} value={statistics.data?.summary.daily} to="/leads" />
            <HeroFigure label={t.dashboard.tasksToday} value={countTasks((days) => days === 0)} to="/tasks" />
            <HeroFigure label={t.dashboard.overdue} value={countTasks((days) => days < 0)} to="/tasks" />
          </dl>
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">{t.dashboard.allProjects}</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label={t.dashboard.newLeads}
              value={show(leads?.leadsCount)}
              note={statistics.data && t.dashboard.ofTotal(formatNumber(statistics.data.summary.total))}
              icon={UserPlus}
              query={statistics}
            />
            <StatTile
              label={t.dashboard.won}
              value={show(leads?.byStatus.success)}
              note={leads && t.dashboard.wonNote(leads.percentages.success)}
              icon={CircleCheckBig}
              tone="success"
              query={statistics}
            />
            <StatTile
              label={t.dashboard.lost}
              value={show(leads?.byStatus.canceled)}
              icon={CircleX}
              tone="destructive"
              query={statistics}
            />
            <StatTile
              label={t.dashboard.tasksDone}
              value={show(tasks?.completed)}
              note={tasks && t.dashboard.tasksNote(formatNumber(tasks.total))}
              icon={ListChecks}
              tone="warning"
              query={statistics}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">{project?.name}</h2>
          <div className="grid items-start gap-3 lg:grid-cols-3">
            <Panel title={t.analytics.trend} query={timeline} className="lg:col-span-2">
              <TrendChart name={t.dashboard.newLeads} axisName={t.analytics.day} points={toTimeline(timeline.data ?? {}, range)} />
            </Panel>
            <Panel
              title={t.dashboard.upcoming}
              query={openTasks}
              className="lg:self-stretch"
              action={
                <Link to="/tasks" className={linkClass}>
                  {t.dashboard.allTasks}
                </Link>
              }
            >
              <UpcomingTasks tasks={openTasks.data ?? []} />
            </Panel>
            <Panel
              title={t.dashboard.funnel}
              query={statuses}
              className={canSeePayments ? 'lg:col-span-2' : 'lg:col-span-3'}
              action={
                <Link to="/leads" className={linkClass}>
                  {t.dashboard.openBoard}
                </Link>
              }
            >
              <StageBars statuses={statuses.data ?? []} />
            </Panel>
            {canSeePayments && (
              <Panel title={t.dashboard.payments} note={t.currency} query={cashflow} className="lg:self-stretch">
                <dl className="divide-y">
                  <Payment label={t.today} value={cashflow.data?.todayAmount} />
                  <Payment label={t.dashboard.last7} value={cashflow.data?.last7DaysAmount} />
                  <Payment label={t.dashboard.last30} value={cashflow.data?.last30DaysAmount} />
                </dl>
              </Panel>
            )}
          </div>
        </section>
      </ProjectGate>
    </Page>
  )
}

function HeroFigure({ label, value, to }: { label: string; value?: number; to: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-white/80">
        <Link to={to} className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          {label}
        </Link>
      </dt>
      <dd className="text-3xl font-semibold tracking-tight">{show(value) ?? '—'}</dd>
    </div>
  )
}

function Payment({ label, value = 0 }: { label: string; value?: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-lg font-semibold" title={formatNumber(value)}>
        {formatCompact(value)}
      </dd>
    </div>
  )
}

function UpcomingTasks({ tasks }: { tasks: Task[] }) {
  // What is due next matters here; the overdue ones are counted at the top.
  const upcoming = tasks.filter((task) => daysFromToday(task.taskDate) >= 0).slice(0, UPCOMING)
  if (upcoming.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{t.dashboard.noTasks}</p>

  return (
    <ul className="divide-y">
      {upcoming.map((task) => (
        <li key={task.id} className="py-2.5 text-sm first:pt-0 last:pb-0">
          <p className={cn('text-xs', daysFromToday(task.taskDate) === 0 ? 'text-success' : 'text-muted-foreground')}>
            {formatDay(task.taskDate)}, {formatTime(task.taskDate)}
          </p>
          <p className="truncate" title={task.description ?? undefined}>
            {task.description || t.feed.task}
          </p>
          {task.leads && (
            <Link to={`/leads/${task.leads.id}`} className="block truncate text-xs text-primary hover:underline">
              {fullName(task.leads) || t.tasks.lead(task.leads.id)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}
