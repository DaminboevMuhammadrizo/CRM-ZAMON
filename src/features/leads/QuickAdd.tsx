import * as React from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCreateLead } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { isPhone, normalizePhone } from '@/lib/validation'
import { getErrorMessage } from '@/services/api'

/** The short form at the top of the first stage: a name and a phone are enough. */
export function QuickAdd({ projectId, statusId }: { projectId: number; statusId: number }) {
  const [open, setOpen] = React.useState(false)
  const [error, setError] = React.useState('')
  const create = useCreateLead()

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-lg border border-dashed border-muted-foreground/40 py-2.5 text-sm text-muted-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        + {t.leads.quickAdd}
      </button>
    )
  }

  const close = () => {
    setOpen(false)
    setError('')
  }

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const firstName = String(form.get('name')).trim()
    const phone = String(form.get('phone'))
    if (!firstName) return setError(t.errors.firstName)
    if (!isPhone(phone)) return setError(t.errors.phone)
    create.mutate(
      { projectId, statusId, firstName, phone: `+${normalizePhone(phone)}` },
      {
        onSuccess: () => {
          toast.success(t.leads.added)
          close()
        },
        onError: (createError) => toast.error(getErrorMessage(createError)),
      }
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(event) => event.key === 'Escape' && close()}
      noValidate
      className="space-y-2 rounded-md border bg-card p-2.5 shadow-xs"
    >
      <Input name="name" aria-label={t.leads.name} placeholder={t.leads.name} autoFocus />
      <Input name="phone" type="tel" aria-label={t.lead.phone} placeholder="+998 90 123 45 67" />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={create.isPending}>
          {create.isPending ? t.adding : t.add}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={close}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}
