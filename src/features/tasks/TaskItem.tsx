import * as React from 'react'
import { Check, MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useDeleteTask, useUpdateTask } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { moveToDay } from '@/lib/tasks'
import { cn, daysFromToday, formatDay, formatTime, fullName } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { Task } from '@/types'

/** An open task: finish it with a result, put it off or delete it. */
export function TaskItem({ task }: { task: Task }) {
  const [finishing, setFinishing] = React.useState(false)
  const [result, setResult] = React.useState('')
  const update = useUpdateTask()
  const remove = useDeleteTask()
  const days = daysFromToday(task.taskDate)
  const onError = (error: Error) => toast.error(getErrorMessage(error))

  const finish = (event: React.FormEvent) => {
    event.preventDefault()
    update.mutate(
      { id: task.id, status: 'FINISHED', result: result.trim() || undefined },
      { onSuccess: () => toast.success(t.tasks.done), onError }
    )
  }
  const putOff = (daysAhead: number) =>
    update.mutate({ id: task.id, taskDate: moveToDay(task.taskDate, daysAhead) }, { onError })

  return (
    <div className="rounded-lg border bg-card px-3.5 py-3 text-sm shadow-xs">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'text-xs tabular-nums',
              days < 0 ? 'text-destructive' : days === 0 ? 'text-success' : 'text-muted-foreground'
            )}
          >
            {formatDay(task.taskDate)}, {formatTime(task.taskDate)}
          </p>
          <p className="mt-0.5 break-words whitespace-pre-wrap">{task.description || t.feed.task}</p>
          {task.leads && (
            <Link to={`/leads/${task.leads.id}`} draggable={false} className="mt-0.5 block truncate text-xs text-primary hover:underline">
              {fullName(task.leads) || t.tasks.lead(task.leads.id)}
            </Link>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="-mr-1.5 h-7 w-7 shrink-0 text-muted-foreground" aria-label={t.tasks.actions}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => putOff(1)}>{t.tasks.toTomorrow}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => putOff(7)}>{t.tasks.toNextWeek}</DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={() => remove.mutate(task, { onSuccess: () => toast.success(t.tasks.deleted), onError })}
            >
              {t.delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {finishing ? (
        <form onSubmit={finish} className="mt-2 flex gap-2">
          <Input
            className="h-8"
            aria-label={t.tasks.result}
            placeholder={t.tasks.resultPlaceholder}
            autoFocus
            value={result}
            onChange={(event) => setResult(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setFinishing(false)}
          />
          <Button type="submit" size="sm" disabled={update.isPending}>
            {t.tasks.finish}
          </Button>
        </form>
      ) : (
        <Button variant="outline" size="sm" className="mt-2 h-7 px-2 text-xs" onClick={() => setFinishing(true)}>
          <Check className="h-3.5 w-3.5" /> {t.tasks.complete}
        </Button>
      )}
    </div>
  )
}
