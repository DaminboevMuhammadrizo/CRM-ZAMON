import { toast } from 'sonner'
import { Board, BoardColumn } from '@/components/common/BoardColumn'
import { Loader } from '@/components/common/Loader'
import { TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { useLeadBoard, useLeadSearch, useLeadStatuses, useLoadMoreLeads, useMoveLead } from '@/hooks/useQueries'
import { t } from '@/i18n'
import type { LeadSearchParams } from '@/lib/leadFilters'
import { formatMoney, formatNumber } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { BoardStage } from '@/types'
import { LeadCard } from './LeadCard'
import { QuickAdd } from './QuickAdd'

interface LeadBoardProps {
  projectId: number
  params: LeadSearchParams
  onClear: () => void
}

export function LeadBoard({ projectId, params, onClear }: LeadBoardProps) {
  const isFiltered = Object.keys(params).length > 0
  const board = useLeadBoard(projectId, !isFiltered)
  // The board endpoint cannot search, so matches come from the search and are sorted into stages here.
  const matches = useLeadSearch(projectId, params, isFiltered)
  const statuses = useLeadStatuses(projectId)
  const loadMore = useLoadMoreLeads(projectId)
  const move = useMoveLead()

  const query = isFiltered ? matches : board
  const error = query.error ?? (isFiltered ? statuses.error : null)
  const found = matches.data?.pages.flatMap((page) => page.leads)
  const stages: BoardStage[] | undefined = isFiltered
    ? found &&
      statuses.data?.map((status) => {
        const leads = found.filter((lead) => lead.statusId === status.id)
        return { status, total: leads.length, leads }
      })
    : board.data

  if (error && !stages) {
    return (
      <TableMessage title={t.leads.loadFailed} text={getErrorMessage(error)}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            query.refetch()
            statuses.refetch()
          }}
        >
          {t.retry}
        </Button>
      </TableMessage>
    )
  }
  if (!stages) return <BoardSkeleton />
  if (stages.length === 0) return <TableMessage title={t.leads.noStages} text={t.leads.noStagesHint} />

  const moveTo = (stage: BoardStage) => (id: number) => {
    if (stage.leads.some((lead) => lead.id === id)) return
    move.mutate({ id, status: stage.status }, { onError: (moveError) => toast.error(getErrorMessage(moveError)) })
  }
  const showMore = (stage: BoardStage) => {
    if (isFiltered || loadMore.isPending || stage.leads.length >= stage.total) return
    loadMore.mutate(stage, { onError: (loadError) => toast.error(getErrorMessage(loadError)) })
  }

  const total = matches.data?.pages[0]?.meta.total ?? 0
  return (
    <div className="flex h-full flex-col">
      {isFiltered && (
        <div className="flex flex-wrap items-center gap-2 px-4 pt-3 text-sm sm:px-5">
          <p className="font-medium" role="status">
            {total === 0 ? t.leads.noneFound : t.leads.found(formatNumber(total))}
          </p>
          {matches.hasNextPage && (
            <Button variant="outline" size="sm" disabled={matches.isFetchingNextPage} onClick={() => matches.fetchNextPage()}>
              {matches.isFetchingNextPage ? t.loading : `${t.showMore} (${found?.length}/${total})`}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClear}>
            {t.leads.clear}
          </Button>
        </div>
      )}
      <div className="min-h-0 flex-1">
        <Board label={t.leads.board}>
          {stages.map((stage, index) => {
            const budget = statuses.data?.find((status) => status.id === stage.status.id)?.leadBudjet
            const count = t.leads.count(formatNumber(stage.total), stage.total)
            const canAdd = index === 0 && !isFiltered
            return (
              <BoardColumn
                key={stage.status.id}
                title={stage.status.name}
                color={stage.status.color}
                subtitle={!isFiltered && budget ? `${count} · ${formatMoney(budget)}` : count}
                empty={stage.leads.length === 0 && !canAdd ? t.leads.emptyColumn : undefined}
                onDropCard={moveTo(stage)}
                onReachEnd={() => showMore(stage)}
              >
                {canAdd && <QuickAdd projectId={projectId} statusId={stage.status.id} />}
                {stage.leads.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} />
                ))}
                {!isFiltered && stage.leads.length < stage.total && (
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => showMore(stage)}>
                    {t.showMore}
                  </Button>
                )}
              </BoardColumn>
            )
          })}
        </Board>
      </div>
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="relative flex h-full gap-3 overflow-hidden p-3 sm:px-5" aria-busy="true">
      <Loader className="absolute inset-0 z-10" />
      {[4, 3, 2, 2].map((cards, column) => (
        <div key={column} className="min-w-72 flex-1 animate-pulse space-y-2 rounded-xl border bg-muted-foreground/[0.07] p-2">
          <div className="mb-3 h-12 rounded-md bg-muted-foreground/10" />
          {Array.from({ length: cards }, (_, index) => (
            <div key={index} className="h-20 rounded-lg bg-card" />
          ))}
        </div>
      ))}
    </div>
  )
}
