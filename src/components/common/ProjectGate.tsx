import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n'
import { useCurrentProject } from '@/hooks/useQueries'
import { getErrorMessage } from '@/services/api'

/** Explains what is missing when there is no project to show data for. */
export function ProjectGate({ children }: { children: ReactNode }) {
  const { projectId, isPending, error, refetch } = useCurrentProject()
  if (projectId !== undefined || isPending) return children

  return (
    <div className="m-4 rounded-xl border bg-card">
      {error ? (
        <TableMessage title={t.loadFailed} text={getErrorMessage(error)}>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t.retry}
          </Button>
        </TableMessage>
      ) : (
        <TableMessage title={t.projectGate.title} text={t.projectGate.text}>
          <Button asChild variant="outline" size="sm">
            <Link to="/settings/projects">{t.projectGate.link}</Link>
          </Button>
        </TableMessage>
      )}
    </div>
  )
}
