import * as React from 'react'
import { toast } from 'sonner'
import { Field, FormDialog } from '@/components/common/FormDialog'
import { Input } from '@/components/ui/input'
import { useDailyLimit, useSaveLimit } from '@/hooks/useMarket'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import { AppDialog, QueryState } from './AppDialog'

interface LimitAppProps {
  projectId: number
  onClose: () => void
}

export function LimitApp({ projectId, onClose }: LimitAppProps) {
  const daily = useDailyLimit(projectId)
  if (daily.data) return <LimitForm projectId={projectId} limit={daily.data.limit} onClose={onClose} />
  return (
    <AppDialog title={t.market.apps.limit[0]} onClose={onClose}>
      <QueryState query={daily} />
    </AppDialog>
  )
}

function LimitForm({ projectId, limit, onClose }: LimitAppProps & { limit: number | null }) {
  const save = useSaveLimit()
  const [value, setValue] = React.useState(limit ? String(limit) : '')
  const [error, setError] = React.useState<string>()

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^[1-9]\d*$/.test(value.trim())) {
      setError(t.limit.error)
      return
    }
    save.mutate(
      { projectId, limit: Number(value) },
      {
        onSuccess: () => {
          toast.success(t.limit.saved)
          onClose()
        },
        onError: (saveError) => toast.error(getErrorMessage(saveError)),
      }
    )
  }

  const [name, text] = t.market.apps.limit
  return (
    <FormDialog title={name} description={text} isPending={save.isPending} onSubmit={onSubmit} onClose={onClose}>
      <Field id="limit" label={t.limit.label} hint={t.limit.hint} error={error} wide>
        <Input
          id="limit"
          inputMode="numeric"
          placeholder="30"
          value={value}
          aria-invalid={!!error}
          onChange={(event) => {
            setValue(event.target.value)
            setError(undefined)
          }}
        />
      </Field>
    </FormDialog>
  )
}
