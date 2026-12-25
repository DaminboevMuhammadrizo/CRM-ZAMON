import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Loader } from '@/components/common/Loader'
import type { PanelQuery } from '@/components/common/Panel'
import { TableMessage } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'

interface AppDialogProps {
  title: string
  description?: string
  /** Shown as a back arrow for the inner steps. */
  onBack?: () => void
  onClose: () => void
  className?: string
  children: ReactNode
}

export function AppDialog({ title, description, onBack, onClose, className, children }: AppDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cn('max-w-2xl', className)} {...(description ? {} : { 'aria-describedby': undefined })}>
        <DialogHeader>
          <div className="flex items-center gap-2">
            {onBack && (
              <Button variant="ghost" size="icon" className="-ml-2 h-8 w-8" aria-label={t.back} onClick={onBack}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <DialogTitle className="min-w-0 break-words">{title}</DialogTitle>
          </div>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

/** The loading or failed state of a query; nothing once there is data. */
export function QueryState({ query }: { query: PanelQuery }) {
  if (query.data !== undefined) return null
  if (!query.error) return <Loader />
  return (
    <TableMessage title={t.loadFailed} text={getErrorMessage(query.error)}>
      <Button variant="outline" size="sm" onClick={() => query.refetch()}>
        {t.retry}
      </Button>
    </TableMessage>
  )
}
