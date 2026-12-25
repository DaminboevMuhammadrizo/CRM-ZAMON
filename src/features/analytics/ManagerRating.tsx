import * as React from 'react'
import { isAxiosError } from 'axios'
import { Crown } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { Segmented } from '@/components/common/Segmented'
import { UserAvatar } from '@/components/common/UserAvatar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AppDialog, QueryState } from '@/features/market/AppDialog'
import { useManagerDetail, useManagerRating, type DayRange } from '@/hooks/useAnalytics'
import { t } from '@/i18n'
import { cn, formatDecimal, formatNumber } from '@/lib/utils'
import type { ManagerSort, ManagerStatistics } from '@/types'
import { ActivityBadge } from './ActivityBadge'
import { ManagerDetails } from './ManagerDetails'

const isMissing = (error: unknown) => isAxiosError(error) && error.response?.status === 404
const nameOf = (manager: ManagerStatistics) => manager.fullName || t.noName

const sortOptions = (Object.keys(t.managers.sorts) as ManagerSort[]).map((value) => ({ value, label: t.managers.sorts[value] }))
const scopeOptions = [
  { value: 'project' as const, label: t.managers.thisProject },
  { value: 'all' as const, label: t.dashboard.allProjects },
]

interface ManagerRatingProps {
  projectId?: number
  range: DayRange
  /** Shown while the server does not have the rating yet. */
  fallback: React.ReactNode
}

export function ManagerRating({ projectId, range, fallback }: ManagerRatingProps) {
  const [sortBy, setSortBy] = React.useState<ManagerSort>('score')
  const [scope, setScope] = React.useState<'project' | 'all'>('project')
  const [opened, setOpened] = React.useState<ManagerStatistics | null>(null)
  const scopeId = scope === 'project' ? projectId : undefined
  // Until the project is known the request would cover all of them.
  const rating = useManagerRating(scopeId, range, sortBy, projectId !== undefined)
  if (!rating.data && isMissing(rating.error)) return fallback

  const managers = rating.data ?? []
  return (
    <Panel
      title={t.managers.title}
      note={t.managers.scoreRule}
      query={rating}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented label={t.managers.sortBy} options={sortOptions} value={sortBy} onChange={setSortBy} />
        <Segmented label={t.managers.scope} options={scopeOptions} value={scope} onChange={setScope} />
      </div>
      {managers.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{t.distribution.noManagers}</p>
      ) : (
        <>
          {managers.length >= 3 && <Podium managers={managers.slice(0, 3)} sortBy={sortBy} onOpen={setOpened} />}
          <RatingTable managers={managers} sortBy={sortBy} onOpen={setOpened} />
        </>
      )}
      {opened && <ManagerDialog manager={opened} projectId={scopeId} range={range} onClose={() => setOpened(null)} />}
    </Panel>
  )
}

/** The figure the managers are ordered by. */
const mainFigure: Record<ManagerSort, (manager: ManagerStatistics) => string> = {
  score: ({ score }) => t.managers.points(formatDecimal(score)),
  success: ({ leads }) => t.managers.wonLeads(leads.success),
  conversion: ({ leads }) => `${formatDecimal(leads.conversion)}%`,
  contacts: ({ contacts }) => t.managers.leadsADay(formatDecimal(contacts.avgPerDay)),
  tasks: ({ tasks }) => t.tasks.count(tasks.finished),
}

const MEDALS = ['bg-amber-400 text-amber-950', 'bg-slate-300 text-slate-800', 'bg-orange-300 text-orange-950']
// Second, first, third: like a real podium. On phones they stay in order.
const PLACES = ['sm:order-2', 'sm:order-1', 'sm:order-3']

interface ListProps {
  managers: ManagerStatistics[]
  sortBy: ManagerSort
  onOpen: (manager: ManagerStatistics) => void
}

function Podium({ managers, sortBy, onOpen }: ListProps) {
  return (
    <ol className="mb-5 grid gap-3 sm:grid-cols-3 sm:items-end">
      {managers.map((manager, index) => (
        <li key={manager.userId} className={PLACES[index]}>
          <button
            type="button"
            onClick={() => onOpen(manager)}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-col sm:text-center',
              index === 0 ? 'border-amber-400/60 bg-amber-400/10 sm:pt-9 sm:pb-7' : 'bg-field'
            )}
          >
            <span className="relative shrink-0">
              {index === 0 && <Crown className="absolute -top-5 left-1/2 hidden h-5 w-5 -translate-x-1/2 text-amber-500 sm:block" aria-hidden="true" />}
              <UserAvatar user={manager} className={index === 0 ? 'h-16 w-16' : 'h-13 w-13'} />
              <Rank rank={manager.rank} className="absolute -right-1.5 -bottom-1.5" />
            </span>
            <span className="min-w-0 sm:mt-1 sm:w-full">
              <span className="block truncate font-semibold">{nameOf(manager)}</span>
              <span className="block text-sm text-muted-foreground">{mainFigure[sortBy](manager)}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Rank({ rank, isLast, className }: { rank: number; isLast?: boolean; className?: string }) {
  return (
    <span
      title={isLast ? t.managers.last : undefined}
      className={cn(
        'grid h-7 min-w-7 place-items-center rounded-full px-1 text-xs font-bold tabular-nums',
        MEDALS[rank - 1] ?? (isLast ? 'bg-destructive/12 text-destructive' : 'bg-muted text-muted-foreground'),
        className
      )}
    >
      {rank}
    </span>
  )
}

function RatingTable({ managers, sortBy, onOpen }: ListProps) {
  const head = (label: string, key?: ManagerSort, className?: string) => (
    <TableHead className={cn('text-right', className, key === sortBy && 'text-primary')}>{label}</TableHead>
  )
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-14">№</TableHead>
          <TableHead>{t.managers.manager}</TableHead>
          {head(t.managers.won, 'success')}
          {head(t.analytics.conversion, 'conversion', 'hidden sm:table-cell')}
          {head(t.managers.contactsPerDay, 'contacts', 'hidden md:table-cell')}
          {head(t.managers.finished, 'tasks', 'hidden md:table-cell')}
          {head(t.managers.overdueNow, undefined, 'hidden lg:table-cell')}
          {head(t.managers.score, 'score')}
        </TableRow>
      </TableHeader>
      <TableBody>
        {managers.map((manager) => (
          <TableRow key={manager.userId} className="relative">
            <TableCell>
              <Rank rank={manager.rank} isLast={managers.length > 3 && manager.rank === managers.length} className="w-7" />
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-3">
                <UserAvatar user={manager} className="hidden h-9 w-9 sm:flex" />
                <div className="min-w-0">
                  {/* The button covers the whole row. */}
                  <button
                    type="button"
                    onClick={() => onOpen(manager)}
                    className="text-left font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                  >
                    {nameOf(manager)}
                  </button>
                  <div className="mt-0.5">
                    <ActivityBadge activity={manager.activity} />
                  </div>
                </div>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatNumber(manager.leads.success)}
              <span className="text-muted-foreground"> / {formatNumber(manager.leads.total)}</span>
            </TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatDecimal(manager.leads.conversion)}%</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{formatDecimal(manager.contacts.avgPerDay)}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{formatNumber(manager.tasks.finished)}</TableCell>
            <TableCell className={cn('hidden text-right tabular-nums lg:table-cell', manager.tasks.overdueNow > 0 && 'text-destructive')}>
              {formatNumber(manager.tasks.overdueNow)}
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-2.5">
                <div className="hidden h-2 w-20 rounded-full bg-muted sm:block">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${manager.score}%` }} />
                </div>
                <span className="w-9 text-right font-semibold tabular-nums">{formatDecimal(manager.score)}</span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

interface ManagerDialogProps {
  manager: ManagerStatistics
  projectId?: number
  range: DayRange
  onClose: () => void
}

function ManagerDialog({ manager, projectId, range, onClose }: ManagerDialogProps) {
  const detail = useManagerDetail(manager.userId, projectId, range)
  return (
    <AppDialog title={nameOf(manager)} onClose={onClose} className="max-w-4xl">
      {detail.data ? <ManagerDetails detail={detail.data} /> : <QueryState query={detail} />}
    </AppDialog>
  )
}

/** What a sales manager sees: only their own results and place. */
export function OwnResults({ userId, projectId, range }: { userId: number; projectId?: number; range: DayRange }) {
  const detail = useManagerDetail(userId, projectId, range, projectId !== undefined)
  if (!detail.data && isMissing(detail.error)) return null
  return (
    <Panel title={t.managers.own} query={detail}>
      {detail.data && <ManagerDetails detail={detail.data} />}
    </Panel>
  )
}
