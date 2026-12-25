import * as React from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Field } from '@/components/common/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useDistribution, useRunDistribution, useSaveDistribution } from '@/hooks/useMarket'
import { useSalesManagers } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { DistributionConfig, DistributionStrategy, User } from '@/types'
import { AppDialog, QueryState } from './AppDialog'

interface AppProps {
  projectId: number
  onClose: () => void
}

export function DistributionApp({ projectId, onClose }: AppProps) {
  const config = useDistribution(projectId)
  const managers = useSalesManagers()
  const [name, text] = t.market.apps.distribution
  return (
    <AppDialog title={name} description={text} onClose={onClose}>
      {config.data === undefined ? (
        <QueryState query={config} />
      ) : !managers.data ? (
        <QueryState query={managers} />
      ) : managers.data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t.distribution.noManagers}</p>
      ) : (
        <DistributionForm projectId={projectId} config={config.data} managers={managers.data} onClose={onClose} />
      )}
    </AppDialog>
  )
}

interface Share {
  userId: number
  name: string
  isActive: boolean
  weight: string
}

/** Splits 100% by the given parts; the first ones take what rounding leaves over. */
function toPercents(parts: number[]): number[] {
  const total = parts.reduce((sum, part) => sum + part, 0)
  if (total <= 0) return parts.map(() => 0)
  const percents = parts.map((part) => Math.floor((part / total) * 100))
  let rest = 100 - percents.reduce((sum, percent) => sum + percent, 0)
  return percents.map((percent, index) => (parts[index] > 0 && rest-- > 0 ? percent + 1 : percent))
}

const splitEvenly = (shares: Share[]): Share[] => {
  const percents = toPercents(shares.map((share) => (share.isActive ? 1 : 0)))
  return shares.map((share, index) => ({ ...share, weight: String(percents[index]) }))
}

function getShares(managers: User[], config: DistributionConfig | null): Share[] {
  const saved = new Map(config?.participants.map((participant) => [participant.userId, participant]))
  const shares = managers.map((manager) => ({
    userId: manager.id,
    name: manager.fullName || manager.email,
    isActive: config ? (saved.get(manager.id)?.isActive ?? false) : true,
    weight: '0',
  }))
  // The server stores any relative weights; here they are always shown as shares of 100%.
  const percents = toPercents(shares.map((share) => (share.isActive ? (saved.get(share.userId)?.weight ?? 1) : 0)))
  return shares.map((share, index) => ({ ...share, weight: String(percents[index]) }))
}

interface DistributionFormProps extends AppProps {
  config: DistributionConfig | null
  managers: User[]
}

function DistributionForm({ projectId, config, managers, onClose }: DistributionFormProps) {
  const save = useSaveDistribution()
  const run = useRunDistribution()
  const [isRunning, setIsRunning] = React.useState(false)
  const [isActive, setIsActive] = React.useState(config?.isActive ?? true)
  const [strategy, setStrategy] = React.useState<DistributionStrategy>(config?.strategy ?? 'ROUND_ROBIN')
  const [interval, setInterval] = React.useState(String(config?.intervalLeads ?? 10))
  const [max, setMax] = React.useState(String(config?.maxNewLeads ?? 20))
  const [shares, setShares] = React.useState(() => getShares(managers, config))

  const active = shares.filter((share) => share.isActive)
  const total = active.reduce((sum, share) => sum + Number(share.weight), 0)
  const problem = active.length === 0 ? t.distribution.needOne : total !== 100 ? t.distribution.need100 : undefined
  const isCount = (value: string) => /^[1-9]\d*$/.test(value.trim())
  const canSave = !problem && isCount(interval) && isCount(max)

  const handleSave = () =>
    save.mutate(
      {
        id: config?.id,
        projectId,
        isActive,
        strategy,
        intervalLeads: Number(interval),
        maxNewLeads: Number(max),
        participants: shares.map((share) => ({
          userId: share.userId,
          isActive: share.isActive,
          weight: share.isActive ? Number(share.weight) : 0,
        })),
      },
      {
        onSuccess: () => {
          toast.success(t.distribution.saved)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )

  return (
    <div className="space-y-6">
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-4">
        <span>
          <span className="block font-medium">{t.distribution.auto}</span>
          <span className="text-sm text-muted-foreground">{isActive ? t.distribution.autoOn : t.distribution.autoOff}</span>
        </span>
        <Switch checked={isActive} onCheckedChange={setIsActive} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="interval"
          label={t.distribution.interval}
          hint={t.distribution.intervalHint}
          error={isCount(interval) ? undefined : t.limit.error}
        >
          <Input id="interval" inputMode="numeric" value={interval} onChange={(event) => setInterval(event.target.value)} />
        </Field>
        <Field id="max" label={t.distribution.max} hint={t.distribution.maxHint} error={isCount(max) ? undefined : t.limit.error}>
          <Input id="max" inputMode="numeric" value={max} onChange={(event) => setMax(event.target.value)} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t.distribution.strategy}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(t.distribution.strategies) as DistributionStrategy[]).map((value) => {
            const [label, hint] = t.distribution.strategies[value]
            return (
              <label
                key={value}
                className={cn(
                  'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
                  strategy === value ? 'border-primary bg-primary/5' : 'hover:bg-accent'
                )}
              >
                <input
                  type="radio"
                  name="strategy"
                  className="sr-only"
                  checked={strategy === value}
                  onChange={() => setStrategy(value)}
                />
                <span className="block font-medium">{label}</span>
                <span className="text-muted-foreground">{hint}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <section>
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <h3 className="font-medium">{t.distribution.shares}</h3>
          <span className={cn('tabular-nums', problem ? 'text-destructive' : 'text-muted-foreground')}>{t.distribution.total(total)}</span>
        </div>
        <ul className="divide-y rounded-lg border">
          {shares.map((share) => (
            <li key={share.userId} className="flex items-center gap-3 px-4 py-2">
              <Switch
                checked={share.isActive}
                aria-label={t.distribution.includes(share.name)}
                onCheckedChange={(next) =>
                  setShares(splitEvenly(shares.map((item) => (item.userId === share.userId ? { ...item, isActive: next } : item))))
                }
              />
              <span className={cn('min-w-0 flex-1 truncate text-sm', !share.isActive && 'text-muted-foreground')}>{share.name}</span>
              <Input
                inputMode="numeric"
                className="w-16 text-right"
                aria-label={t.distribution.shareOf(share.name)}
                disabled={!share.isActive}
                value={share.weight}
                onChange={({ target }) => {
                  const weight = target.value.replace(/\D/g, '').slice(0, 3)
                  setShares(shares.map((item) => (item.userId === share.userId ? { ...item, weight } : item)))
                }}
              />
              <span className="text-sm text-muted-foreground">%</span>
            </li>
          ))}
        </ul>
        {problem && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {problem}
          </p>
        )}
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        {config && (
          <Button variant="outline" className="mr-auto" onClick={() => setIsRunning(true)}>
            {t.distribution.run}
          </Button>
        )}
        <Button disabled={!canSave || save.isPending} onClick={handleSave}>
          {save.isPending ? t.saving : t.save}
        </Button>
      </div>
      {isRunning && config && (
        <ConfirmDialog
          title={t.distribution.runTitle}
          confirmLabel={t.distribution.run}
          pendingLabel={t.loading}
          isPending={run.isPending}
          onClose={() => setIsRunning(false)}
          onConfirm={() =>
            run.mutate(config, {
              onSuccess: () => {
                toast.success(t.distribution.ran)
                setIsRunning(false)
              },
              onError: (error) => toast.error(getErrorMessage(error)),
            })
          }
        >
          {t.distribution.runText}
        </ConfirmDialog>
      )}
    </div>
  )
}
