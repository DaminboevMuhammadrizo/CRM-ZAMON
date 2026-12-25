import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field, FormDialog } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useCreateStage, useUpdateStage } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { LeadStatus } from '@/types'

const COLORS = ['#64748b', '#3b82f6', '#06b6d4', '#22a06b', '#eab308', '#f97316', '#ef4444', '#a855f7']
const schema = z.object({ name: z.string().trim().min(1, t.errors.name), color: z.string() })

interface StageFormDialogProps {
  projectId: number
  stage?: LeadStatus
  /** The stage a new one goes after. */
  after: number
  onClose: () => void
}

export function StageFormDialog({ projectId, stage, after, onClose }: StageFormDialogProps) {
  const create = useCreateStage()
  const update = useUpdateStage()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: stage?.name ?? '', color: stage?.color ?? COLORS[1] },
  })
  const color = useWatch({ control, name: 'color' })
  // Keep a colour chosen elsewhere available.
  const colors = stage?.color && !COLORS.includes(stage.color) ? [stage.color, ...COLORS] : COLORS

  const onSubmit = handleSubmit((values) => {
    const callbacks = {
      onSuccess: () => {
        toast.success(stage ? t.pipeline.updated : t.pipeline.created)
        onClose()
      },
      onError: (error: Error) => toast.error(getErrorMessage(error)),
    }
    if (stage) update.mutate({ id: stage.id, ...values }, callbacks)
    else create.mutate({ projectId, after, ...values }, callbacks)
  })

  return (
    <FormDialog
      title={stage ? t.pipeline.edit : t.pipeline.new}
      isPending={create.isPending || update.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="name" label={t.pipeline.name} error={errors.name?.message} wide>
        <Input id="name" placeholder={t.pipeline.namePlaceholder} aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium">{t.pipeline.color}</legend>
        <div className="flex flex-wrap gap-2">
          {colors.map((value) => (
            <label
              key={value}
              className={cn(
                'h-8 w-8 cursor-pointer rounded-full ring-offset-2 ring-offset-popover has-focus-visible:ring-2 has-focus-visible:ring-ring',
                color === value && 'ring-2 ring-foreground'
              )}
              style={{ backgroundColor: value }}
            >
              <input type="radio" value={value} aria-label={value} className="sr-only" {...register('color')} />
            </label>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  )
}
