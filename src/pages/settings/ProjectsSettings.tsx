import * as React from 'react'
import { Plus } from 'lucide-react'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { ResourceTable, type Column } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { ProjectFormDialog } from '@/features/ProjectFormDialog'
import { useListState } from '@/hooks/useListState'
import { useDeleteProject, useProjects } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { formatDate } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import type { Project } from '@/types'
import { SettingsSection } from './SettingsSection'

const columns: Column<Project>[] = [
  { header: t.projects.project, cell: (project) => project.name, className: 'font-medium' },
  { header: t.projects.address, cell: (project) => project.address, className: 'text-muted-foreground' },
  {
    header: t.projects.blocks,
    cell: (project) => project._count?.blocs ?? 0,
    className: 'hidden sm:table-cell text-right tabular-nums',
  },
  {
    header: t.projects.added,
    cell: (project) => formatDate(project.createdAt),
    className: 'hidden md:table-cell whitespace-nowrap text-muted-foreground',
  },
]

export function ProjectsSettings() {
  const list = useListState()
  const query = useProjects(list.params)
  const deleteProject = useDeleteProject()
  const canDelete = useAuthStore((state) => state.user?.role !== 'SALESMANAGER')
  const [form, setForm] = React.useState<{ project?: Project } | null>(null)
  const [deleting, setDeleting] = React.useState<{ item: Project; name: string } | null>(null)

  return (
    <SettingsSection
      title={t.settings.projects}
      description={t.projects.text}
      action={
        <Button onClick={() => setForm({})}>
          <Plus className="h-4 w-4" /> {t.projects.new}
        </Button>
      }
    >
      <ResourceTable
        columns={columns}
        query={query}
        list={list}
        onEdit={(project) => setForm({ project })}
        onDelete={canDelete ? (project) => setDeleting({ item: project, name: project.name }) : undefined}
      />
      {form && <ProjectFormDialog project={form.project} onClose={() => setForm(null)} />}
      <DeleteDialog
        mutation={deleteProject}
        title={t.projects.deleteTitle}
        target={deleting}
        consequence={t.projects.deleteText}
        onClose={() => setDeleting(null)}
      />
    </SettingsSection>
  )
}
