import * as React from 'react'
import { ContactRound, ListPlus, FileText, Info, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { SelectField } from '@/components/common/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLeadMoods, useLeadSources, useSalesManagers, useUpdateLead, type LeadValues } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { findProblem, toDetails, toOtherDetails, type Detail } from '@/lib/otherDetails'
import { formatDate, formatMoney, formatNumber, formatPhone } from '@/lib/utils'
import { isPhone, normalizePhone } from '@/lib/validation'
import { getErrorMessage, getFileUrl } from '@/services/api'
import type { LeadDetail } from '@/types'
import { OtherDetails } from './OtherDetails'

const FIELDS = [
  'firstName',
  'lastName',
  'phone',
  'extraPhone',
  'adress',
  'birthDate',
  'assignedUserId',
  'budjet',
  'leadSourceId',
  'moodId',
  'tags',
] as const
type Values = Record<(typeof FIELDS)[number], string>

// Radix selects cannot hold an empty value.
const NONE = 'none'

const toValues = (lead: LeadDetail): Values => ({
  firstName: lead.firstName,
  lastName: lead.lastName ?? '',
  phone: formatPhone(lead.phone),
  extraPhone: lead.extraPhone ? formatPhone(lead.extraPhone) : '',
  budjet: lead.budjet ? formatNumber(lead.budjet) : '',
  leadSourceId: lead.leadSourceId?.toString() ?? '',
  assignedUserId: lead.assignedUser?.id.toString() ?? '',
  adress: lead.adress ?? '',
  birthDate: lead.birthDate?.slice(0, 10) ?? '',
  moodId: lead.moodId?.toString() ?? '',
  tags: lead.tag.map((tag) => tag.name).join(', '),
})

/** Every field is editable in place; Save and Cancel appear once something has changed. */
export function LeadPanel({ lead }: { lead: LeadDetail }) {
  const update = useUpdateLead(lead.id)
  const { data: sources = [] } = useLeadSources(lead.projectId)
  const { data: moods = [] } = useLeadMoods()
  const managers = useSalesManagers()

  // Only what the person typed is kept here; everything else always comes from the latest lead,
  // so reloads after a save, note or task never disturb the form.
  const [edits, setEdits] = React.useState<Partial<Values>>({})
  const [editedDetails, setEditedDetails] = React.useState<Detail[] | null>(null)
  const [errors, setErrors] = React.useState<Partial<Record<keyof Values | 'details', string>>>({})
  const saved = toValues(lead)
  const form = { ...saved, ...edits }
  const changed = (key: keyof Values) => form[key].trim() !== saved[key]
  const isDirty = FIELDS.some(changed) || editedDetails !== null

  const edit = (key: keyof Values, value: string) => setEdits((current) => ({ ...current, [key]: value }))
  const input = (key: keyof Values) => ({
    id: key,
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => edit(key, event.target.value),
    'aria-invalid': !!errors[key],
  })
  const discard = () => {
    setEdits({})
    setEditedDetails(null)
    setErrors({})
  }

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const budget = form.budjet.replace(/[\s,]/g, '')
    // Older leads can hold numbers in other formats; only a changed number has to be valid.
    const problems: typeof errors = {}
    if (changed('firstName') && !form.firstName.trim()) problems.firstName = t.errors.firstName
    if (changed('phone') && !isPhone(form.phone)) problems.phone = t.errors.phone
    if (changed('extraPhone') && form.extraPhone.trim() && !isPhone(form.extraPhone)) problems.extraPhone = t.errors.phone
    if (changed('budjet') && !/^\d*$/.test(budget)) problems.budjet = t.errors.digits
    if (changed('birthDate') && !form.birthDate) problems.birthDate = t.lead.birthDateClear
    if (editedDetails) problems.details = findProblem(editedDetails)
    setErrors(problems)
    if (Object.values(problems).some(Boolean)) return

    // Send only real changes, so a colleague's newer edit of another field is never overwritten.
    const changes: LeadValues = {}
    if (changed('firstName')) changes.firstName = form.firstName.trim()
    if (changed('lastName')) changes.lastName = form.lastName.trim() || null
    if (changed('phone')) changes.phone = normalizePhone(form.phone)
    if (changed('extraPhone')) changes.extraPhone = normalizePhone(form.extraPhone) || null
    if (changed('budjet')) changes.budjet = Number(budget)
    if (changed('leadSourceId')) changes.leadSourceId = Number(form.leadSourceId)
    if (changed('assignedUserId')) changes.assignedUserId = Number(form.assignedUserId)
    if (changed('adress')) changes.adress = form.adress.trim() || null
    if (changed('birthDate')) changes.birthDate = form.birthDate
    if (changed('moodId')) changes.moodId = Number(form.moodId) || null
    if (editedDetails) changes.otherDetails = toOtherDetails(editedDetails, lead)
    if (changed('tags')) {
      changes.tag = [...new Set(form.tags.split(',').map((tag) => tag.trim()).filter(Boolean))]
    }
    update.mutate(changes, {
      onSuccess: () => {
        // Keep whatever was typed while the save was on its way.
        setEdits((current) =>
          Object.fromEntries(Object.entries(current).filter(([key, value]) => value !== edits[key as keyof Values]))
        )
        setEditedDetails((current) => (current === editedDetails ? null : current))
        toast.success(t.lead.saved)
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    })
  }

  const sourceOptions = sources
    .filter((source) => source.isActive || source.id === lead.leadSourceId)
    .map((source) => ({ value: String(source.id), label: source.name }))
  const managerOptions = (managers.data ?? []).map((user) => ({ value: String(user.id), label: user.fullName || user.email }))
  const assigned = lead.assignedUser
  if (assigned && !managerOptions.some((option) => option.value === String(assigned.id))) {
    managerOptions.unshift({ value: String(assigned.id), label: assigned.fullName || `#${assigned.id}` })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <Section title={t.lead.contact} icon={<ContactRound className="h-4 w-4" />}>
          <Row id="firstName" label={t.lead.firstName} error={errors.firstName}>
            <Input placeholder={t.lead.empty} {...input('firstName')} />
          </Row>
          <Row id="lastName" label={t.lead.lastName}>
            <Input placeholder={t.lead.empty} {...input('lastName')} />
          </Row>
          <Row id="phone" label={t.lead.phone} error={errors.phone}>
            <div className="flex items-center">
              <Input type="tel" {...input('phone')} />
              <a
                href={`tel:+${normalizePhone(lead.phone)}`}
                aria-label={t.lead.call(formatPhone(lead.phone))}
                className="shrink-0 rounded p-2 text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Phone className="h-4 w-4" />
              </a>
            </div>
          </Row>
          <Row id="extraPhone" label={t.lead.extraPhone} error={errors.extraPhone}>
            <Input type="tel" placeholder={t.lead.empty} {...input('extraPhone')} />
          </Row>
          <Row id="adress" label={t.lead.address}>
            <Input placeholder={t.lead.empty} {...input('adress')} />
          </Row>
          <Row id="birthDate" label={t.lead.birthDate} error={errors.birthDate}>
            <Input type="date" {...input('birthDate')} />
          </Row>
        </Section>

        <Section title={t.lead.info} icon={<Info className="h-4 w-4" />}>
          <Row id="assignedUserId" label={t.lead.responsible}>
            {managers.data ? (
              <SelectField
                id="assignedUserId"
                value={form.assignedUserId}
                onChange={(value) => edit('assignedUserId', value)}
                options={managerOptions}
                placeholder={t.lead.nobody}
              />
            ) : (
              <p className="px-3 py-2 text-sm">{assigned?.fullName ?? t.lead.nobody}</p>
            )}
          </Row>
          <Row id="budjet" label={`${t.lead.budget}, ${t.currency}`} error={errors.budjet}>
            <Input inputMode="numeric" placeholder="0" {...input('budjet')} />
          </Row>
          <Row id="leadSourceId" label={t.lead.source}>
            <SelectField
              id="leadSourceId"
              value={form.leadSourceId}
              onChange={(value) => edit('leadSourceId', value)}
              options={sourceOptions}
            />
          </Row>
          {moods.length > 0 && (
            <Row id="moodId" label={t.filter.mood}>
              <SelectField
                id="moodId"
                value={form.moodId || NONE}
                onChange={(value) => edit('moodId', value === NONE ? '' : value)}
                options={[{ value: NONE, label: '—' }, ...moods.map((mood) => ({ value: String(mood.id), label: mood.name }))]}
              />
            </Row>
          )}
          <Row id="tags" label={t.lead.tags}>
            <Input placeholder={t.lead.tagsPlaceholder} {...input('tags')} />
          </Row>
        </Section>

        <Section title={t.lead.other} icon={<ListPlus className="h-4 w-4" />}>
          <OtherDetails details={editedDetails ?? toDetails(lead)} error={errors.details} onChange={setEditedDetails} />
        </Section>

        {lead.saleContracts.length > 0 && (
          <Section title={t.lead.contracts} icon={<FileText className="h-4 w-4" />}>
            <ul className="space-y-2 text-sm">
              {lead.saleContracts.map((contract) => (
                <li key={contract.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    {contract.contractFile ? (
                      <a href={getFileUrl(contract.contractFile)} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        {contract.contractNumber}
                      </a>
                    ) : (
                      contract.contractNumber
                    )}
                    <span className="ml-2 text-xs text-muted-foreground">{formatDate(contract.contractDate)}</span>
                  </span>
                  <span className="tabular-nums">{formatMoney(contract.totalPrice)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      {isDirty && (
        <div className="flex shrink-0 gap-2 border-t bg-card px-4 py-3">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? t.saving : t.save}
          </Button>
          <Button type="button" variant="ghost" onClick={discard}>
            {t.cancel}
          </Button>
        </div>
      )}
    </form>
  )
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 border-b pb-2 text-sm font-semibold">
        <span className="text-primary" aria-hidden="true">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

function Row({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] items-center gap-x-2 py-1">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <div className="min-w-0">{children}</div>
      {error && (
        <p role="alert" className="col-start-2 px-3 pb-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
