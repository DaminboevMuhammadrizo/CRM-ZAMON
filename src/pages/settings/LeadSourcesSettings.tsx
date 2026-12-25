import * as React from 'react'
import { Plus, Power } from 'lucide-react'
import { toast } from 'sonner'
import { Loader } from '@/components/common/Loader'
import { ProjectGate } from '@/components/common/ProjectGate'
import { RowActions, TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { LeadSourceFormDialog } from '@/features/LeadSourceFormDialog'
import { useCurrentProject, useLeadSources, useToggleLeadSource } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { LeadSource } from '@/types'
import { SettingsSection } from './SettingsSection'

export function LeadSourcesSettings() {
  const { projectId } = useCurrentProject()
  const { data, error, isPending, refetch } = useLeadSources(projectId)
  const toggle = useToggleLeadSource()
  const [form, setForm] = React.useState<{ source?: LeadSource } | null>(null)

  const handleToggle = (source: LeadSource) =>
    toggle.mutate(source.id, {
      onSuccess: () => toast.success(source.isActive ? t.sources.turnedOff(source.name) : t.sources.turnedOn(source.name)),
      onError: (toggleError) => toast.error(getErrorMessage(toggleError)),
    })

  return (
    <SettingsSection
      title={t.settings.sources}
      description={t.sources.text}
      action={
        <Button onClick={() => setForm({})} disabled={projectId === undefined}>
          <Plus className="h-4 w-4" /> {t.sources.new}
        </Button>
      }
    >
      <ProjectGate>
        <div className="rounded-xl border bg-card">
          {error && !data ? (
            <TableMessage title={t.loadFailed} text={getErrorMessage(error)}>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                {t.retry}
              </Button>
            </TableMessage>
          ) : isPending ? (
            <Loader />
          ) : data.length === 0 ? (
            <TableMessage title={t.empty} text={t.emptyHint} />
          ) : (
            <ul className="divide-y">
              {data.map((source) => (
                <li key={source.id} className="flex items-center gap-3 px-4 py-1.5 text-sm">
                  <span className={cn('min-w-0 flex-1 truncate font-medium', !source.isActive && 'text-muted-foreground')}>
                    {source.name}
                  </span>
                  {!source.isActive && <span className="text-xs text-muted-foreground">{t.sources.off}</span>}
                  <RowActions onEdit={() => setForm({ source })}>
                    <DropdownMenuItem onSelect={() => handleToggle(source)}>
                      <Power className="mr-2 h-4 w-4" /> {source.isActive ? t.sources.turnOff : t.sources.turnOn}
                    </DropdownMenuItem>
                  </RowActions>
                </li>
              ))}
            </ul>
          )}
        </div>
      </ProjectGate>
      {form && projectId !== undefined && (
        <LeadSourceFormDialog projectId={projectId} source={form.source} onClose={() => setForm(null)} />
      )}
    </SettingsSection>
  )
}
