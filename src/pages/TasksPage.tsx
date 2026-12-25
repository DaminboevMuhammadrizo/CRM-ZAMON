import * as React from 'react'
import { toast } from 'sonner'
import { Board, BoardColumn } from '@/components/common/BoardColumn'
import { ProjectGate } from '@/components/common/ProjectGate'
import { TableMessage } from '@/components/common/ResourceTable'
import { Page } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { SnowCap } from '@/components/common/SnowCap'
import { getNeglect } from '@/lib/snow'
import { TaskItem } from '@/features/tasks/TaskItem'
import { useCurrentProject, useOpenTasks, useUpdateTask } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { draggableCard } from '@/lib/drag'
import { moveToDay } from '@/lib/tasks'
import { daysFromToday } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { Task } from '@/types'

const columns: { title: string; color: string; has: (days: number) => boolean; dropDay?: number }[] = [
  { title: t.tasks.overdue, color: '#ef4444', has: (days) => days < 0 },
  { title: t.today, color: '#22a06b', has: (days) => days === 0, dropDay: 0 },
  { title: t.tomorrow, color: '#3b82f6', has: (days) => days === 1, dropDay: 1 },
  { title: t.tasks.later, color: '#94a3b8', has: (days) => days > 1 },
]

export function TasksPage() {
  const { projectId } = useCurrentProject()
  const { data: tasks, error, refetch } = useOpenTasks(projectId)
  const update = useUpdateTask()

  const moveTo = (day: number) => (id: number) => {
    const task = tasks?.find((item) => item.id === id)
    if (!task || daysFromToday(task.taskDate) === day) return
    update.mutate(
      { id, taskDate: moveToDay(task.taskDate, day) },
      { onError: (moveError) => toast.error(getErrorMessage(moveError)) }
    )
  }

  return (
    <Page title={t.tasks.title} flush>
      <ProjectGate>
        {error && !tasks ? (
          <TableMessage title={t.tasks.loadFailed} text={getErrorMessage(error)}>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t.retry}
            </Button>
          </TableMessage>
        ) : (
          <Board label={t.tasks.title}>
            {columns.map(({ title, color, has, dropDay }) => (
              <TaskColumn
                key={title}
                title={title}
                color={color}
                tasks={tasks?.filter((task) => has(daysFromToday(task.taskDate)))}
                onDropCard={dropDay === undefined ? undefined : moveTo(dropDay)}
              />
            ))}
          </Board>
        )}
      </ProjectGate>
    </Page>
  )
}

const STEP = 30

/** Snow falls on overdue tasks only, and melts when the lead was opened lately. */
function getTaskNeglect(task: Task): number {
  const overdue = -daysFromToday(task.taskDate)
  if (overdue <= 0) return 0
  return (task.leads && getNeglect(task.leads.id, overdue + 1)) ?? overdue + 1
}

interface TaskColumnProps {
  title: string
  color: string
  tasks?: Task[]
  onDropCard?: (id: number) => void
}

function TaskColumn({ title, color, tasks, onDropCard }: TaskColumnProps) {
  // The server sends every task at once; years of overdue ones must not slow the page down.
  const [shown, setShown] = React.useState(STEP)
  const showMore = () => setShown((count) => (count < (tasks?.length ?? 0) ? count + STEP : count))

  return (
    <BoardColumn
      title={title}
      color={color}
      subtitle={tasks ? t.tasks.count(tasks.length) : t.loading}
      empty={tasks?.length === 0 ? t.tasks.none : undefined}
      onDropCard={onDropCard}
      onReachEnd={showMore}
    >
      {tasks?.slice(0, shown).map((task) => (
        <div key={task.id} {...draggableCard(task.id)} className="cursor-grab active:cursor-grabbing">
          <SnowCap days={getTaskNeglect(task)} seed={task.id} />
          <TaskItem task={task} />
        </div>
      ))}
      {tasks && tasks.length > shown && (
        <Button variant="ghost" size="sm" className="w-full" onClick={showMore}>
          {t.showMore}
        </Button>
      )}
    </BoardColumn>
  )
}
