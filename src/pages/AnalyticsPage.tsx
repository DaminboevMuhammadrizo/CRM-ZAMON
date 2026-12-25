import * as React from 'react'
import { CalendarDays, ListChecks, Percent, UserPlus } from 'lucide-react'
import { PartsBar } from '@/components/common/PartsBar'
import { Panel } from '@/components/common/Panel'
import { ProjectGate } from '@/components/common/ProjectGate'
import { Segmented } from '@/components/common/Segmented'
import { StageBars } from '@/components/common/StageBars'
import { StatTile } from '@/components/common/StatTile'
import { TrendChart } from '@/components/common/TrendChart'
import { Page } from '@/components/layout'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ManagerRating, OwnResults } from '@/features/analytics/ManagerRating'
import { useEmployeeStatistics, useLeadTimeline, useOwnActivity, useTaskStatistics, type DayRange } from '@/hooks/useAnalytics'
import { useCurrentProject, useLeadStatuses } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { dayValue } from '@/lib/leadFilters'
import { canSeeManagerRating } from '@/lib/roles'
import { toTimeline } from '@/lib/timeline'
import { formatDate, formatDecimal, formatNumber } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import type { TaskStatistics } from '@/types'

const PERIODS = { today: 1, week: 7, month: 30, quarter: 90, all: null, custom: null } as const
type AnalyticsPeriod = keyof typeof PERIODS
const periodOptions = (Object.keys(PERIODS) as AnalyticsPeriod[]).map((value) => ({ value, label: t.periods[value] }))

export function AnalyticsPage() {
  const { projectId } = useCurrentProject()
  const [period, setPeriod] = React.useState<AnalyticsPeriod>('month')
  const [custom, setCustom] = React.useState({ from: dayValue(29), to: dayValue() })
  const days = PERIODS[period]
  const range: DayRange = period === 'custom' ? custom : days ? { from: dayValue(days - 1), to: dayValue() } : {}

  const timeline = useLeadTimeline(projectId, range)
  const tasks = useTaskStatistics(projectId, range)
  const user = useAuthStore((state) => state.user)
  const statuses = useLeadStatuses(projectId)
  const activity = useOwnActivity(projectId)

  const newLeads = timeline.data && Object.values(timeline.data).reduce((sum, count) => sum + count, 0)
  const points = toTimeline(timeline.data ?? {}, range)
  const firstDay = range.from ?? Object.keys(timeline.data ?? {}).sort()[0]
  const dayCount = firstDay
    ? Math.max(1, Math.round((Date.parse(range.to ?? dayValue()) - Date.parse(firstDay.slice(0, 10))) / 86_400_000) + 1)
    : 1

  const closed = (type: string) =>
    statuses.data?.filter((status) => status.type === type).reduce((sum, status) => sum + (status.leadCount ?? 0), 0) ?? 0
  const won = closed('SUCCESS')
  const finished = won + closed('CANCELED')
  const limit = activity.data?.find((day) => day.limit)?.limit

  return (
    <Page title={t.analytics.title}>
      <ProjectGate>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label={t.periods.label} options={periodOptions} value={period} onChange={setPeriod} />
          {period === 'custom' && (
            <div className="flex items-center gap-2">
              {(['from', 'to'] as const).map((edge) => (
                <Input
                  key={edge}
                  type="date"
                  aria-label={`${t.periods.label}, ${t[edge]}`}
                  className="w-40"
                  value={custom[edge]}
                  min={edge === 'to' ? custom.from : undefined}
                  max={edge === 'from' ? custom.to : dayValue()}
                  onChange={({ target }) =>
                    // A half-typed or reversed date must not reach the server.
                    target.value && target.validity.valid && setCustom({ ...custom, [edge]: target.value })
                  }
                />
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label={t.analytics.newLeads}
            value={newLeads === undefined ? undefined : formatNumber(newLeads)}
            icon={UserPlus}
            query={timeline}
          />
          <StatTile
            label={t.analytics.perDay}
            value={newLeads === undefined ? undefined : formatDecimal(newLeads / dayCount)}
            icon={CalendarDays}
            query={timeline}
          />
          <StatTile
            label={t.analytics.conversion}
            value={statuses.data && (finished ? `${formatDecimal((won / finished) * 100)}%` : '—')}
            note={t.analytics.conversionNote}
            icon={Percent}
            tone="success"
            query={statuses}
          />
          <StatTile
            label={t.analytics.tasksDone}
            value={tasks.data && `${formatDecimal(tasks.data.finishedPercent)}%`}
            note={tasks.data && t.analytics.tasksOf(formatNumber(tasks.data.finished), formatNumber(tasks.data.total))}
            icon={ListChecks}
            tone="warning"
            query={tasks}
          />
        </div>

        {user?.role === 'SALESMANAGER' && <OwnResults userId={user.id} projectId={projectId} range={range} />}

        <Panel title={t.analytics.trend} query={timeline}>
          {newLeads ? (
            <TrendChart name={t.analytics.newLeads} axisName={t.analytics.day} points={points} />
          ) : (
            <Empty text={t.analytics.noLeads} />
          )}
        </Panel>

        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title={t.analytics.stages} note={t.analytics.stagesNote} query={statuses}>
            <StageBars statuses={statuses.data ?? []} />
          </Panel>
          <div className="grid min-w-0 content-start gap-3">
            <Panel title={t.analytics.tasks} query={tasks}>
              {tasks.data?.total ? <PartsBar parts={getTaskParts(tasks.data)} /> : <Empty text={t.analytics.noTasks} />}
            </Panel>
            <Panel title={t.analytics.activity} note={t.analytics.activityNote} query={activity}>
              <TrendChart
                name={t.analytics.activity}
                axisName={t.analytics.day}
                kind="bars"
                points={(activity.data ?? []).map(({ date, count }) => ({
                  label: formatDate(date).slice(0, 5),
                  title: formatDate(date),
                  value: count,
                }))}
                limit={limit ? { label: t.analytics.limit, value: limit } : undefined}
              />
            </Panel>
          </div>
        </div>

        {canSeeManagerRating(user?.role) ? (
          <ManagerRating projectId={projectId} range={range} fallback={<Team projectId={projectId} range={range} />} />
        ) : (
          <Team projectId={projectId} range={range} />
        )}
      </ProjectGate>
    </Page>
  )
}

const Empty = ({ text }: { text: string }) => <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>

const getTaskParts = (tasks: TaskStatistics) => [
  { label: t.analytics.finished, value: tasks.finished, color: 'bg-success' },
  { label: t.analytics.inTime, value: tasks.started - tasks.expired, color: 'bg-primary' },
  { label: t.analytics.expired, value: tasks.expired, color: 'bg-destructive' },
]

function Team({ projectId, range }: { projectId?: number; range: DayRange }) {
  const team = useEmployeeStatistics(projectId, range)
  // The server lists the whole company, including people who do not work with leads.
  const active = (team.data ?? [])
    .filter((person) => person.leadCount > 0 || person.finishedTasks > 0)
    .sort((a, b) => b.leadCount - a.leadCount || b.finishedTasks - a.finishedTasks)

  return (
    <Panel title={t.analytics.team} query={team}>
      {active.length === 0 ? (
        <Empty text={t.analytics.noTeam} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t.analytics.employee}</TableHead>
              <TableHead className="text-right">{t.analytics.leads}</TableHead>
              <TableHead className="hidden w-1/4 sm:table-cell">{t.analytics.share}</TableHead>
              <TableHead className="hidden text-right md:table-cell">
                {t.analytics.budget}, {t.currency}
              </TableHead>
              <TableHead className="text-right">{t.analytics.finishedTasks}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {active.map((person) => (
              <TableRow key={person.userId}>
                <TableCell className="font-medium">{person.name}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(person.leadCount)}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${person.leadPercent}%` }} />
                    </div>
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                      {Math.round(person.leadPercent)}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">{formatNumber(person.leadBudget)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(person.finishedTasks)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  )
}
