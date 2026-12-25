import * as React from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Loader } from '@/components/common/Loader'
import { ProjectGate } from '@/components/common/ProjectGate'
import { RowActions, TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { StageFormDialog } from '@/features/StageFormDialog'
import { useCurrentProject, useDeleteStage, useLeadStatuses, useReorderStages } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { formatNumber } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { LeadStatus } from '@/types'
import { SettingsSection } from './SettingsSection'

const isFinal = (stage: LeadStatus) => stage.type === 'SUCCESS' || stage.type === 'CANCELED'

export function PipelineSettings() {
  const { projectId } = useCurrentProject()
  const { data: stages, error, refetch } = useLeadStatuses(projectId)
  const reorder = useReorderStages()
  const deleteStage = useDeleteStage()
  const [form, setForm] = React.useState<{ stage?: LeadStatus } | null>(null)
  const [deleting, setDeleting] = React.useState<{ item: LeadStatus; name: string } | null>(null)

  // The server can only put a stage after another one, so both directions swap a pair of neighbours.
  const swap = (upper: LeadStatus, lower: LeadStatus) => {
    if (projectId === undefined) return
    reorder.mutate(
      { projectId, statusId: upper.id, after: lower.id },
      { onError: (reorderError) => toast.error(getErrorMessage(reorderError)) }
    )
  }

  return (
    <SettingsSection
      title={t.settings.pipeline}
      description={t.pipeline.text}
      action={
        <Button onClick={() => setForm({})} disabled={!stages}>
          <Plus className="h-4 w-4" /> {t.pipeline.new}
        </Button>
      }
    >
      <ProjectGate>
        <div className="rounded-xl border bg-card">
          {error && !stages ? (
            <TableMessage title={t.loadFailed} text={getErrorMessage(error)}>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                {t.retry}
              </Button>
            </TableMessage>
          ) : !stages ? (
            <Loader />
          ) : stages.length === 0 ? (
            <TableMessage title={t.leads.noStages} />
          ) : (
            <ul className="divide-y">
              {stages.map((stage, index) => (
                <li key={stage.id} className="flex items-center gap-3 px-4 py-1.5 text-sm">
                  <span
                    className="h-6 w-1.5 shrink-0 rounded-full bg-muted-foreground"
                    style={stage.color ? { backgroundColor: stage.color } : undefined}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{stage.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t.leads.count(formatNumber(stage.leadCount ?? 0), stage.leadCount ?? 0)}
                  </span>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                      aria-label={t.pipeline.up(stage.name)}
                      disabled={index === 0 || reorder.isPending}
                      onClick={() => swap(stages[index - 1], stage)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                      aria-label={t.pipeline.down(stage.name)}
                      disabled={index === stages.length - 1 || reorder.isPending}
                      onClick={() => swap(stage, stages[index + 1])}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <RowActions
                      onEdit={() => setForm({ stage })}
                      // The server keeps the built-in stages and those that still hold leads.
                      onDelete={
                        stage.type || stage.leadCount ? undefined : () => setDeleting({ item: stage, name: stage.name })
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </ProjectGate>
      {form && projectId !== undefined && (
        <StageFormDialog
          projectId={projectId}
          stage={form.stage}
          after={stages?.filter((stage) => !isFinal(stage)).at(-1)?.id ?? 0}
          onClose={() => setForm(null)}
        />
      )}
      <DeleteDialog mutation={deleteStage} title={t.pipeline.deleteTitle} target={deleting} onClose={() => setDeleting(null)} />
    </SettingsSection>
  )
}
