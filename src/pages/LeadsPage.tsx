import * as React from 'react'
import { Plus, Search, SlidersHorizontal, UsersRound, Wallet } from 'lucide-react'
import { ProjectGate } from '@/components/common/ProjectGate'
import { Page } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LeadBoard } from '@/features/leads/LeadBoard'
import { LeadFilterDialog } from '@/features/leads/LeadFilterDialog'
import { NewLeadDialog } from '@/features/leads/NewLeadDialog'
import { useListState } from '@/hooks/useListState'
import { useCurrentProject, useLeadStatuses } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { countFilters, emptyFilters, toSearchParams } from '@/lib/leadFilters'
import { formatCompact, formatNumber } from '@/lib/utils'

export function LeadsPage() {
  const { projectId } = useCurrentProject()
  // Filters belong to one project, so switching projects starts afresh.
  return <Leads key={projectId} projectId={projectId} />
}

function Leads({ projectId }: { projectId?: number }) {
  const list = useListState()
  const [filters, setFilters] = React.useState(emptyFilters)
  const [open, setOpen] = React.useState<'filter' | 'new' | null>(null)
  const { data: statuses } = useLeadStatuses(projectId)

  const { search } = list.params
  const params = { ...toSearchParams(filters), ...(search && { search }) }
  const filterCount = countFilters(filters)
  const total = statuses?.reduce((sum, status) => sum + (status.leadCount ?? 0), 0)
  const budget = statuses?.reduce((sum, status) => sum + (status.leadBudjet ?? 0), 0)

  return (
    <Page
      title={t.leads.title}
      flush
      tools={
        projectId !== undefined && (
          <>
            <div className="relative min-w-0 flex-1 md:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label={t.search}
                placeholder={t.leads.searchPlaceholder}
                value={list.search}
                onChange={(event) => list.setSearch(event.target.value)}
                className="pl-9"
              />
            </div>
            <Button variant={filterCount ? 'default' : 'outline'} className="shrink-0" onClick={() => setOpen('filter')}>
              <SlidersHorizontal className="h-4 w-4" />
              {t.filter.button}
              {filterCount > 0 && <span className="rounded bg-primary-foreground/20 px-1.5 text-xs">{filterCount}</span>}
            </Button>
          </>
        )
      }
      actions={
        <>
          {total !== undefined && (
            <div className="hidden h-9 items-center divide-x overflow-hidden rounded-full border bg-primary/8 text-sm font-semibold tabular-nums xl:flex">
              <span className="flex items-center gap-2 px-3.5">
                <UsersRound className="h-4 w-4 text-primary" aria-hidden="true" />
                {t.leads.count(formatNumber(total), total)}
              </span>
              {!!budget && (
                <span className="flex items-center gap-2 px-3.5">
                  <Wallet className="h-4 w-4 text-success" aria-hidden="true" />
                  {formatCompact(budget)} {t.currency}
                </span>
              )}
            </div>
          )}
          <Button onClick={() => setOpen('new')} disabled={projectId === undefined} className="px-3">
            <Plus className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">{t.leads.new}</span>
          </Button>
        </>
      }
    >
      <ProjectGate>
        {projectId !== undefined && (
          <LeadBoard
            projectId={projectId}
            params={params}
            onClear={() => {
              setFilters(emptyFilters)
              list.setSearch('')
            }}
          />
        )}
      </ProjectGate>
      {open === 'new' && projectId !== undefined && <NewLeadDialog projectId={projectId} onClose={() => setOpen(null)} />}
      {open === 'filter' && projectId !== undefined && (
        <LeadFilterDialog projectId={projectId} filters={filters} onApply={setFilters} onClose={() => setOpen(null)} />
      )}
    </Page>
  )
}
