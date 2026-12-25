import type { UseMutationResult } from '@tanstack/react-query'
import { toast } from 'sonner'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import { ConfirmDialog } from './ConfirmDialog'

interface DeleteDialogProps<T> {
  mutation: UseMutationResult<unknown, Error, T>
  title: string
  target: { item: T; name: string } | null
  /** What happens to the record; defaults to permanent removal. */
  consequence?: string
  onClose: () => void
}

export function DeleteDialog<T>({ mutation, title, target, consequence = t.cannotUndo, onClose }: DeleteDialogProps<T>) {
  if (!target) return null

  const handleDelete = () =>
    mutation.mutate(target.item, {
      onSuccess: () => {
        toast.success(t.deleted(target.name))
        onClose()
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    })

  return (
    <ConfirmDialog
      title={title}
      confirmLabel={t.delete}
      pendingLabel={t.deleting}
      destructive
      isPending={mutation.isPending}
      onConfirm={handleDelete}
      onClose={onClose}
    >
      <span className="font-medium text-foreground">{target.name}</span> {consequence}
    </ConfirmDialog>
  )
}
