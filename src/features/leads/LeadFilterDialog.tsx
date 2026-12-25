import * as React from 'react'
import { Field, SelectField } from '@/components/common/FormDialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useLeadMoods, useLeadSources, useLeadStatuses, useSalesManagers, useVisitors } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { countFilters, dayValue, emptyFilters, type LeadFilters } from '@/lib/leadFilters'
import { cn } from '@/lib/utils'

// Radix selects cannot hold an empty value.
const ANY = 'any'

const quickFilters = [
  { label: t.filter.addedToday, get: () => ({ createdFrom: dayValue(), createdTo: dayValue() }) },
  { label: t.filter.addedYesterday, get: () => ({ createdFrom: dayValue(1), createdTo: dayValue(1) }) },
  { label: t.filter.added7, get: () => ({ createdFrom: dayValue(6), createdTo: dayValue() }) },
  { label: t.filter.added30, get: () => ({ createdFrom: dayValue(29), createdTo: dayValue() }) },
  { label: t.filter.notesToday, get: () => ({ descriptionDateFrom: dayValue(), descriptionDateTo: dayValue() }) },
]

interface LeadFilterDialogProps {
  projectId: number
  filters: LeadFilters
  onApply: (filters: LeadFilters) => void
  onClose: () => void
}

export function LeadFilterDialog({ projectId, filters, onApply, onClose }: LeadFilterDialogProps) {
  const [draft, setDraft] = React.useState(filters)
  const { data: statuses = [] } = useLeadStatuses(projectId)
  const { data: sources = [] } = useLeadSources(projectId)
  const { data: managers } = useSalesManagers()
  const { data: moods = [] } = useLeadMoods()
  const { data: visitors = [] } = useVisitors()

  const apply = (next: LeadFilters) => {
    onApply(next)
    onClose()
  }
  const set = (key: keyof LeadFilters, value: string) => setDraft((current) => ({ ...current, [key]: value }))

  const text = (key: keyof LeadFilters, props?: React.ComponentProps<typeof Input>) => (
    <Input id={`filter-${key}`} value={draft[key]} onChange={(event) => set(key, event.target.value)} {...props} />
  )
  const select = (key: keyof LeadFilters, label: string, options: { id: number; name: string }[]) => (
    <Field id={`filter-${key}`} label={label}>
      <SelectField
        id={`filter-${key}`}
        value={draft[key] || ANY}
        onChange={(value) => set(key, value === ANY ? '' : value)}
        options={[{ value: ANY, label: t.filter.any }, ...options.map(({ id, name }) => ({ value: String(id), label: name }))]}
      />
    </Field>
  )
  const range = (label: string, from: keyof LeadFilters, to: keyof LeadFilters, props: React.ComponentProps<typeof Input>) => (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm leading-none font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {text(from, { ...props, 'aria-label': `${label}, ${t.from}`, placeholder: t.from })}
        {text(to, { ...props, 'aria-label': `${label}, ${t.to}`, placeholder: t.to })}
      </div>
    </fieldset>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{t.filter.title}</DialogTitle>
          <DialogDescription>{t.filter.hint}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            apply(draft)
          }}
        >
          <div className="grid gap-6 md:grid-cols-[13rem_1fr]">
            <div className="md:border-r md:pr-5">
              <h3 className="mb-2 text-sm font-semibold">{t.filter.quick}</h3>
              <ul className="flex flex-wrap gap-1.5 md:flex-col md:gap-1">
                {quickFilters.map(({ label, get }) => {
                  const values = get()
                  const isActive = Object.entries(values).every(([key, value]) => filters[key as keyof LeadFilters] === value)
                  return (
                    <li key={label}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => apply({ ...emptyFilters, ...values })}
                        className={cn(
                          'w-full rounded-md border px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:border-transparent',
                          isActive ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-accent'
                        )}
                      >
                        {label}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="grid content-start gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {select('statusId', t.lead.stage, statuses)}
              {select('leadSourceId', t.lead.source, sources)}
              {managers &&
                select('assignedUserId', t.lead.responsible, managers.map((user) => ({ id: user.id, name: user.fullName || user.email })))}
              {moods.length > 0 && select('moodId', t.filter.mood, moods)}
              {visitors.length > 0 &&
                select('visitorId', t.filter.visitor, visitors.map((visitor) => ({ id: visitor.id, name: visitor.fullName })))}
              <Field id="filter-tag" label={t.filter.tag}>
                {text('tag', { placeholder: 'vip' })}
              </Field>
              <Field id="filter-adress" label={t.lead.address}>
                {text('adress', { placeholder: t.filter.addressPlaceholder })}
              </Field>
              {range(t.filter.budget, 'budjetFrom', 'budjetTo', { inputMode: 'numeric' })}
              {range(t.filter.created, 'createdFrom', 'createdTo', { type: 'date' })}
              {range(t.filter.birthDate, 'birthDateFrom', 'birthDateTo', { type: 'date' })}
              <Field id="filter-descriptionText" label={t.filter.note}>
                {text('descriptionText', { placeholder: t.filter.notePlaceholder })}
              </Field>
              {range(t.filter.noteDate, 'descriptionDateFrom', 'descriptionDateTo', { type: 'date' })}
            </div>
          </div>
          <div className="mt-7 flex gap-2 border-t pt-5">
            <Button type="button" variant="ghost" size="lg" disabled={countFilters(draft) === 0} onClick={() => apply(emptyFilters)}>
              {t.filter.clear}
            </Button>
            <Button type="submit" size="lg" className="ml-auto">
              {t.filter.apply}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
