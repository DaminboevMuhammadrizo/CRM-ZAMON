import * as React from 'react'
import { ArrowLeft, ChevronDown, MoreHorizontal, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Loader } from '@/components/common/Loader'
import { TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { LeadFeed } from '@/features/leads/LeadFeed'
import { LeadPanel } from '@/features/leads/LeadPanel'
import { StageMenu } from '@/features/leads/StageMenu'
import { useDeleteLead, useLead, useLeadStatuses } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { rememberVisit } from '@/lib/snow'
import { cn, formatPhone, fullName } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { LeadDetail } from '@/types'

export function LeadPage() {
  const id = Number(useParams().id)
  const { data: lead, error, refetch } = useLead(id)

  if (!lead) {
    if (!error) return <Loader className="h-full" />
    return (
      <TableMessage title={t.lead.notOpened} text={getErrorMessage(error)}>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t.retry}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/leads">{t.lead.back}</Link>
          </Button>
        </div>
      </TableMessage>
    )
  }
  return <Lead key={lead.id} lead={lead} />
}

function Lead({ lead }: { lead: LeadDetail }) {
  React.useEffect(() => rememberVisit(lead.id), [lead.id])
  const navigate = useNavigate()
  const deleteLead = useDeleteLead()
  const [deleting, setDeleting] = React.useState(false)
  const isDeleted = deleteLead.isSuccess
  React.useEffect(() => {
    if (isDeleted) navigate('/leads', { replace: true })
  }, [isDeleted, navigate])
  // Phones show one half at a time; wide screens show both.
  const [tab, setTab] = React.useState<'details' | 'feed'>('details')
  const name = fullName(lead) || formatPhone(lead.phone)

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <div className={cn('flex flex-col border-r bg-card lg:w-[27rem] lg:shrink-0', tab === 'details' ? 'min-h-0 flex-1 lg:flex-none' : 'shrink-0')}>
        <header className="shrink-0 border-b px-4 pt-3 pb-4">
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="icon" className="-ml-2 shrink-0">
              <Link to="/leads" aria-label={t.lead.back}>
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold" title={name}>
              {name}
            </h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="-mr-2 shrink-0" aria-label={t.lead.actions}>
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(true)}>
                  <Trash2 className="mr-2 h-4 w-4" /> {t.lead.delete}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            #{lead.id}
            {lead.tag.map((tag) => (
              <span key={tag.id} className="ml-1.5 rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                {tag.name}
              </span>
            ))}
          </p>
          <StageBar lead={lead} />
        </header>

        <div className="no-snow grid grid-cols-2 border-b lg:hidden">
          {(['details', 'feed'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
              className={cn(
                'border-b-2 py-2.5 text-sm font-medium',
                tab === item ? 'border-primary' : 'border-transparent text-muted-foreground'
              )}
            >
              {item === 'details' ? t.lead.details : t.lead.feedTab}
            </button>
          ))}
        </div>
        {/* Hidden, not unmounted, so unsaved edits survive switching tabs. */}
        <div className={cn('min-h-0 flex-1 flex-col', tab === 'details' ? 'flex' : 'hidden lg:flex')}>
          <LeadPanel lead={lead} />
        </div>
      </div>
      <div className={cn('min-h-0 min-w-0 flex-1', tab !== 'feed' && 'hidden lg:block')}>
        <LeadFeed lead={lead} />
      </div>

      <DeleteDialog
        mutation={deleteLead}
        title={t.lead.deleteTitle}
        target={deleting ? { item: lead, name } : null}
        consequence={t.lead.deleteText}
        onClose={() => setDeleting(false)}
      />
    </div>
  )
}

/** The current stage and how far along the pipeline it is; opens the list of stages. */
function StageBar({ lead }: { lead: LeadDetail }) {
  const { data: statuses = [] } = useLeadStatuses(lead.projectId)
  const current = statuses.findIndex((status) => status.id === lead.statusId)

  return (
    <StageMenu projectId={lead.projectId} lead={lead}>
      <button
        type="button"
        aria-label={t.lead.changeStage}
        className="mt-3 block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-1 text-sm font-medium">
          {lead.status?.name ?? t.lead.noStage}
          <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </span>
        <span className="mt-1.5 flex gap-0.5" aria-hidden="true">
          {statuses.map((status, index) => (
            <span
              key={status.id}
              className="h-1.5 flex-1 rounded-sm bg-muted"
              style={index <= current ? { backgroundColor: lead.status?.color ?? 'var(--color-primary)' } : undefined}
            />
          ))}
        </span>
      </button>
    </StageMenu>
  )
}
