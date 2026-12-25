import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { StatusPill } from '@/components/common/StatusPill'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useLeadStatuses, useMoveLead } from '@/hooks/useQueries'
import { getErrorMessage } from '@/services/api'

interface StageMenuProps {
  projectId?: number
  lead: { id: number; statusId: number | null }
  /** The trigger button. */
  children: ReactNode
}

export function StageMenu({ projectId, lead, children }: StageMenuProps) {
  const { data: statuses = [] } = useLeadStatuses(projectId)
  const move = useMoveLead()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
        {statuses.map((status) => (
          <DropdownMenuItem
            key={status.id}
            disabled={status.id === lead.statusId}
            onSelect={() =>
              move.mutate({ id: lead.id, status }, { onError: (error) => toast.error(getErrorMessage(error)) })
            }
          >
            <StatusPill label={status.name} color={status.color} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
