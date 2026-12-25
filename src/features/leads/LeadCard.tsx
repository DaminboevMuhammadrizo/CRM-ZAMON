import * as React from 'react'
import { MessageSquare } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SnowCap } from '@/components/common/SnowCap'
import { t } from '@/i18n'
import { draggableCard } from '@/lib/drag'
import { getNeglect } from '@/lib/snow'
import { cn, dayFromToday, daysFromToday, formatDay, formatMoney, formatPhone, fullName } from '@/lib/utils'
import type { LeadCardData } from '@/types'

export const LeadCard = React.memo(function LeadCard({ lead }: { lead: LeadCardData }) {
  const name = fullName(lead)
  const phone = formatPhone(lead.phone)
  const details = [lead.leadSource?.name, lead.assignedUser?.fullName].filter(Boolean).join(' · ')

  // Search results come without the note, so their age counts from the day they were added.
  const lastTouch = lead.commentDate ?? (lead.createdAt ? daysFromToday(lead.createdAt) : null)

  const noteDay = lead.comment && typeof lead.commentDate === 'number' ? dayFromToday(lead.commentDate) : undefined
  const shownDay = noteDay ?? lead.createdAt

  return (
    <article
      {...draggableCard(lead.id)}
      // The padding fills the gap above, where snow on the card needs room: nothing is drawn outside of the article.
      className="-mt-2 cursor-grab pt-2 [contain-intrinsic-size:auto_92px] [content-visibility:auto] active:cursor-grabbing"
    >
      <SnowCap days={getNeglect(lead.id, lastTouch === null ? null : -lastTouch)} seed={lead.id} />
      {/* Green means someone has already written a note about this lead. */}
      <div
        className={cn(
          'relative rounded-lg border bg-card px-3.5 py-3 text-sm shadow-xs transition-[border-color,box-shadow] hover:border-primary/50 hover:shadow-md',
          lead.comment && 'noted border-success/60'
        )}
      >
        <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate tabular-nums">{name ? phone : `#${lead.id}`}</span>
          {shownDay && <span className={cn('shrink-0', noteDay && 'text-success')}>{formatDay(shownDay)}</span>}
        </div>
        {/* The link covers the whole card. */}
        <Link
          to={`/leads/${lead.id}`}
          draggable={false}
          className="mt-0.5 block truncate font-semibold text-primary after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {name || phone}
        </Link>
        {details && <p className="mt-0.5 truncate text-xs text-muted-foreground">{details}</p>}
        {lead.comment && (
          <p className="mt-1.5 flex items-start gap-1.5 text-success" title={lead.comment}>
            <MessageSquare className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2 min-w-0 break-words">{lead.comment}</span>
          </p>
        )}
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium tabular-nums">{lead.budjet ? formatMoney(lead.budjet) : ''}</span>
          {lead.taskRemainingDays !== undefined && <TaskMark days={lead.taskRemainingDays} />}
        </div>
      </div>
    </article>
  )
})

function TaskMark({ days }: { days: number | null }) {
  const [label, tone] =
    days === null
      ? [t.leads.noTasks, 'text-warning']
      : days < 0
        ? [t.leads.overdue, 'text-destructive']
        : days === 0
          ? [t.leads.taskToday, 'text-success']
          : [days === 1 ? t.leads.taskTomorrow : t.leads.taskIn(days), 'text-muted-foreground']
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5', tone)}>
      {label}
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
    </span>
  )
}
