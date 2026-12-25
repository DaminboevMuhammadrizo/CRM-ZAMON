import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field, FormDialog, SelectField } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useCreateLead, useLeadSources, useLeadStatuses } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { isPhone, normalizePhone, optionalAmount } from '@/lib/validation'
import { getErrorMessage } from '@/services/api'

const schema = z.object({
  firstName: z.string().trim().min(1, t.errors.firstName),
  lastName: z.string().trim(),
  phone: z.string().trim().refine(isPhone, t.errors.phone),
  adress: z.string().trim(),
  leadSourceId: z.string(),
  statusId: z.string(),
  budjet: optionalAmount,
})

type Values = z.infer<typeof schema>

interface NewLeadDialogProps {
  projectId: number
  onClose: () => void
}

export function NewLeadDialog({ projectId, onClose }: NewLeadDialogProps) {
  const create = useCreateLead()
  const { data: sources = [] } = useLeadSources(projectId)
  const { data: statuses = [] } = useLeadStatuses(projectId)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      adress: '',
      leadSourceId: '',
      statusId: '',
      budjet: '',
    },
  })

  const onSubmit = handleSubmit((form) => {
    create.mutate(
      {
        projectId,
        firstName: form.firstName,
        lastName: form.lastName || undefined,
        // Creating takes the number with a plus sign, updating without it.
        phone: `+${normalizePhone(form.phone)}`,
        adress: form.adress || undefined,
        budjet: form.budjet ? Number(form.budjet) : undefined,
        leadSourceId: form.leadSourceId ? Number(form.leadSourceId) : undefined,
        statusId: form.statusId ? Number(form.statusId) : undefined,
      },
      {
        onSuccess: () => {
          toast.success(t.leads.added)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  })

  const sourceOptions = sources
    .filter((source) => source.isActive)
    .map((source) => ({ value: String(source.id), label: source.name }))
  const statusOptions = statuses.map((status) => ({ value: String(status.id), label: status.name }))

  return (
    <FormDialog
      title={t.leads.new}
      submitLabel={t.add}
      isPending={create.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="firstName" label={t.lead.firstName} error={errors.firstName?.message}>
        <Input id="firstName" aria-invalid={!!errors.firstName} {...register('firstName')} />
      </Field>
      <Field id="lastName" label={t.lead.optional(t.lead.lastName)}>
        <Input id="lastName" {...register('lastName')} />
      </Field>
      <Field id="phone" label={t.lead.phone} error={errors.phone?.message}>
        <Input id="phone" type="tel" placeholder="+998 90 123 45 67" aria-invalid={!!errors.phone} {...register('phone')} />
      </Field>
      <Field id="budjet" label={t.lead.optional(t.filter.budget)} error={errors.budjet?.message}>
        <Input id="budjet" inputMode="numeric" aria-invalid={!!errors.budjet} {...register('budjet')} />
      </Field>
      <Field id="leadSourceId" label={t.lead.optional(t.lead.source)}>
        <Controller
          control={control}
          name="leadSourceId"
          render={({ field }) => (
            <SelectField
              id="leadSourceId"
              value={field.value}
              onChange={field.onChange}
              options={sourceOptions}
            />
          )}
        />
      </Field>
      <Field id="statusId" label={t.lead.stage}>
        <Controller
          control={control}
          name="statusId"
          render={({ field }) => (
            <SelectField
              id="statusId"
              value={field.value}
              onChange={field.onChange}
              options={statusOptions}
              placeholder={statuses.find((status) => status.type === 'NEW')?.name}
            />
          )}
        />
      </Field>
      <Field id="adress" label={t.lead.optional(t.lead.address)} wide>
        <Input id="adress" {...register('adress')} />
      </Field>
    </FormDialog>
  )
}
