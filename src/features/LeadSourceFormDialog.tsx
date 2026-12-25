import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field, FormDialog } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useSaveLeadSource } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import type { LeadSource } from '@/types'

const schema = z.object({ name: z.string().trim().min(1, t.errors.name) })

interface LeadSourceFormDialogProps {
  projectId: number
  source?: LeadSource
  onClose: () => void
}

export function LeadSourceFormDialog({ projectId, source, onClose }: LeadSourceFormDialogProps) {
  const save = useSaveLeadSource()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: source?.name ?? '' } })

  const onSubmit = handleSubmit(({ name }) => {
    save.mutate(
      { id: source?.id, projectId, name },
      {
        onSuccess: () => {
          toast.success(source ? t.sources.updated : t.sources.created)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  })

  return (
    <FormDialog
      title={source ? t.sources.edit : t.sources.new}
      isPending={save.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="name" label={t.sources.name} error={errors.name?.message} wide>
        <Input id="name" placeholder="Instagram" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
    </FormDialog>
  )
}
