import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field, FormDialog } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useSaveProject } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import type { Project } from '@/types'

const schema = z.object({
  name: z.string().trim().min(1, t.errors.name),
  address: z.string().trim().min(1, t.errors.address),
})

export function ProjectFormDialog({ project, onClose }: { project?: Project; onClose: () => void }) {
  const save = useSaveProject()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: project?.name ?? '', address: project?.address ?? '' },
  })

  const onSubmit = handleSubmit((values) => {
    save.mutate(
      { id: project?.id, values },
      {
        onSuccess: () => {
          toast.success(project ? t.projects.updated : t.projects.created)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  })

  return (
    <FormDialog
      title={project ? t.projects.edit : t.projects.new}
      isPending={save.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="name" label={t.projects.name} error={errors.name?.message} wide>
        <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field id="address" label={t.projects.address} error={errors.address?.message} wide>
        <Input id="address" aria-invalid={!!errors.address} {...register('address')} />
      </Field>
    </FormDialog>
  )
}
