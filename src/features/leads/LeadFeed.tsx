import * as React from 'react'
import { CheckCircle2, Trash2, UserPlus, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { TaskItem } from '@/features/tasks/TaskItem'
import { useAddNote, useAddTask, useDeleteNote, useSalesManagers } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { toLocalInput } from '@/lib/tasks'
import { cn, formatDay, formatTime } from '@/lib/utils'
import { getErrorMessage, getFileUrl } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { LeadDetail, Note, Task } from '@/types'

type Entry = { key: string; at: string } & (
  | { kind: 'created' }
  | { kind: 'note'; note: Note }
  | { kind: 'task'; task: Task }
)

function toEntries(lead: LeadDetail): Entry[] {
  const entries: Entry[] = [
    { key: 'created', at: lead.createdAt, kind: 'created' },
    ...lead.description.map((note): Entry => ({ key: `note-${note.id}`, at: note.createdAt, kind: 'note', note })),
    ...lead.tasks
      .filter((task) => task.status !== 'STARTED')
      .map((task): Entry => ({ key: `task-${task.id}`, at: task.updatedAt ?? task.taskDate, kind: 'task', task })),
  ]
  return entries.sort((a, b) => a.at.localeCompare(b.at))
}

/** The lead's history from oldest to newest, open tasks, and the box to add more. */
export function LeadFeed({ lead }: { lead: LeadDetail }) {
  const user = useAuthStore((state) => state.user)
  const { data: managers = [] } = useSalesManagers()
  const deleteNote = useDeleteNote()
  const [deleting, setDeleting] = React.useState<{ item: Note; name: string } | null>(null)
  const scroller = React.useRef<HTMLDivElement>(null)

  const entries = toEntries(lead)
  const openTasks = lead.tasks
    .filter((task) => task.status === 'STARTED')
    .sort((a, b) => a.taskDate.localeCompare(b.taskDate))

  // Like a chat: the newest entry is at the bottom and in view.
  React.useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [entries.length])

  const authorOf = (note: Note) => {
    if (note.ownerId === user?.id) return t.feed.you
    const author = [lead.assignedUser, ...managers].find((person) => person && person.id === note.ownerId)
    return author?.fullName ?? t.feed.colleague
  }

  return (
    <section className="flex h-full min-w-0 flex-col" aria-label={t.feed.label}>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <ol className="flex min-h-full flex-col justify-end gap-2">
          {entries.map((entry, index) => {
            const day = formatDay(entry.at)
            const isNewDay = index === 0 || formatDay(entries[index - 1].at) !== day
            return (
              <li key={entry.key}>
                {isNewDay && <p className="py-2 text-center text-xs text-muted-foreground">{day}</p>}
                {entry.kind === 'created' && (
                  <Event icon={<UserPlus className="h-4 w-4" />} at={entry.at}>
                    {t.feed.created}
                    {lead.leadSource && `, ${t.feed.source(lead.leadSource.name)}`}
                  </Event>
                )}
                {entry.kind === 'task' && (
                  <Event
                    icon={
                      entry.task.status === 'FINISHED' ? (
                        <CheckCircle2 className="h-4 w-4 text-success" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )
                    }
                    at={entry.at}
                  >
                    {entry.task.status === 'FINISHED' ? t.feed.taskDone : t.feed.taskCanceled}: {entry.task.description || t.feed.task}
                    {entry.task.result && <span className="block text-foreground">{entry.task.result}</span>}
                  </Event>
                )}
                {entry.kind === 'note' && (
                  <div className="group rounded-lg border bg-card px-3.5 py-2.5 text-sm shadow-xs">
                    <div className="flex h-5 items-center gap-2 text-xs text-muted-foreground">
                      <span className="tabular-nums">{formatTime(entry.at)}</span>
                      <span className="truncate font-medium">{authorOf(entry.note)}</span>
                      <button
                        type="button"
                        aria-label={t.feed.deleteNote}
                        onClick={() => setDeleting({ item: entry.note, name: t.feed.thisNote })}
                        className="ml-auto rounded p-1 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:opacity-0 md:group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {entry.note.text && <p className="mt-0.5 break-words whitespace-pre-wrap">{entry.note.text}</p>}
                    {entry.note.audio && (
                      <audio controls preload="none" src={getFileUrl(entry.note.audio)} className="mt-2 h-9 w-full max-w-sm" />
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      <div className="shrink-0 space-y-2 px-4 pb-4 sm:px-6">
        {openTasks.length > 0 && (
          <div className="max-h-52 space-y-1.5 overflow-y-auto" role="group" aria-label={t.feed.openTasks}>
            {openTasks.map((task) => (
              <TaskItem key={task.id} task={task} />
            ))}
          </div>
        )}
        <Composer lead={lead} />
      </div>
      <DeleteDialog mutation={deleteNote} title={t.feed.deleteNoteTitle} target={deleting} onClose={() => setDeleting(null)} />
    </section>
  )
}

function Event({ icon, at, children }: { icon: React.ReactNode; at: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 px-3.5 py-1 text-sm text-muted-foreground">
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {icon}
      </span>
      <p className="min-w-0 break-words">
        <span className="mr-2 text-xs tabular-nums">{formatTime(at)}</span>
        {children}
      </p>
    </div>
  )
}

function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  // Today: an hour from now. Later days: ten in the morning.
  if (days === 0) date.setHours(date.getHours() + 1)
  else date.setHours(10, 0, 0, 0)
  return toLocalInput(date)
}

const DUE_PRESETS = [
  { label: t.today, days: 0 },
  { label: t.tomorrow, days: 1 },
  { label: t.feed.inWeek, days: 7 },
]

function Composer({ lead }: { lead: LeadDetail }) {
  const [mode, setMode] = React.useState<'note' | 'task'>('note')
  const [text, setText] = React.useState('')
  const [due, setDue] = React.useState(() => inDays(1))
  const addNote = useAddNote()
  const addTask = useAddTask()
  const isPending = addNote.isPending || addTask.isPending
  const canSubmit = text.trim() !== '' && (mode === 'note' || due !== '') && !isPending

  const submit = () => {
    if (!canSubmit) return
    const target = { projectId: lead.projectId, leadsId: lead.id }
    const callbacks = {
      onSuccess: () => setText(''),
      onError: (error: Error) => toast.error(getErrorMessage(error)),
    }
    if (mode === 'note') addNote.mutate({ ...target, text: text.trim() }, callbacks)
    else addTask.mutate({ ...target, description: text.trim(), date: new Date(due).toISOString() }, callbacks)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="rounded-lg border bg-card shadow-xs focus-within:border-primary"
    >
      <div className="flex flex-wrap items-center gap-1 px-2 pt-2">
        {(['note', 'task'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === item}
            onClick={() => setMode(item)}
            className={cn(
              'rounded px-2.5 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              mode === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t.feed[item]}
          </button>
        ))}
        {mode === 'task' && (
          <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
            {DUE_PRESETS.map((preset) => (
              <Button key={preset.label} type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setDue(inDays(preset.days))}>
                {preset.label}
              </Button>
            ))}
            <Input
              type="datetime-local"
              aria-label={t.feed.due}
              className="h-7 w-48 px-2 py-0 text-xs"
              value={due}
              onChange={(event) => setDue(event.target.value)}
            />
          </div>
        )}
      </div>
      <div className="flex items-end gap-2 p-2">
        <Textarea
          rows={2}
          aria-label={t.feed[mode]}
          placeholder={mode === 'note' ? t.feed.notePlaceholder : t.feed.taskPlaceholder}
          className="min-h-0 resize-none"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
          }}
        />
        <Button type="submit" size="sm" disabled={!canSubmit}>
          {isPending ? t.adding : t.add}
        </Button>
      </div>
    </form>
  )
}
