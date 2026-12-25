import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Plus } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Field, FormDialog, SelectField } from '@/components/common/FormDialog'
import { ProjectGate } from '@/components/common/ProjectGate'
import { RowActions, TableMessage } from '@/components/common/ResourceTable'
import { Segmented } from '@/components/common/Segmented'
import { Page } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QueryState } from '@/features/market/AppDialog'
import { useDeleteSmsTemplate, useSaveSmsTemplate, useSendSms, useSmsHistory, useSmsTemplates } from '@/hooks/useMarket'
import { useCurrentProject, useLeadStatuses } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { canEditSmsTemplates } from '@/lib/roles'
import { measureSms } from '@/lib/sms'
import { cn, formatDate, formatNumber, formatPhone, formatTime, fullName } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { SmsTemplate } from '@/types'

type Tab = keyof typeof t.sms.tabs
const tabs = (Object.keys(t.sms.tabs) as Tab[]).map((value) => ({ value, label: t.sms.tabs[value] }))
const APPROVED = 1

export function SmsPage() {
  const { projectId } = useCurrentProject()
  const [tab, setTab] = React.useState<Tab>('send')
  return (
    <Page
      title={t.sms.title}
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link to="/market">
            <ArrowLeft className="h-4 w-4" /> {t.market.title}
          </Link>
        </Button>
      }
    >
      <ProjectGate>
        <div className="flex">
          <Segmented label={t.sms.title} options={tabs} value={tab} onChange={setTab} />
        </div>
        {projectId !== undefined &&
          (tab === 'send' ? (
            <SendForm key={projectId} projectId={projectId} onSent={() => setTab('history')} />
          ) : tab === 'templates' ? (
            <Templates />
          ) : (
            <History projectId={projectId} />
          ))}
      </ProjectGate>
    </Page>
  )
}

const ALL = 'all'

function SendForm({ projectId, onSent }: { projectId: number; onSent: () => void }) {
  const templates = useSmsTemplates()
  const statuses = useLeadStatuses(projectId)
  const send = useSendSms()
  const [templateId, setTemplateId] = React.useState('')
  const [stage, setStage] = React.useState(ALL)
  const [isConfirming, setIsConfirming] = React.useState(false)
  if (!templates.data) return <QueryState query={templates} />
  if (!statuses.data) return <QueryState query={statuses} />

  const approved = templates.data.filter((template) => template.eskizStatus === APPROVED)
  if (approved.length === 0) return <TableMessage title={t.sms.noApproved} />

  const picked = approved.find((template) => String(template.id) === templateId)
  const recipients = statuses.data
    .filter((status) => stage === ALL || String(status.id) === stage)
    .reduce((sum, status) => sum + (status.leadCount ?? 0), 0)

  const handleSend = () =>
    send.mutate(
      { projectId, templateId: Number(templateId), statusId: stage === ALL ? undefined : Number(stage) },
      {
        onSuccess: ({ data }) => {
          toast.success(t.sms.sent(data.sent, data.failed))
          onSent()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
        onSettled: () => setIsConfirming(false),
      }
    )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-5 rounded-xl border bg-card p-5">
        <Field id="sms-template" label={t.sms.template}>
          <SelectField
            id="sms-template"
            value={templateId}
            onChange={setTemplateId}
            options={approved.map((template) => ({ value: String(template.id), label: template.name }))}
          />
        </Field>
        <Field id="sms-stage" label={t.sms.recipients}>
          <SelectField
            id="sms-stage"
            value={stage}
            onChange={setStage}
            options={[
              { value: ALL, label: t.sms.allLeads },
              ...statuses.data.map((status) => ({
                value: String(status.id),
                label: `${status.name} (${formatNumber(status.leadCount ?? 0)})`,
              })),
            ]}
          />
        </Field>
        <Button size="lg" disabled={!picked || recipients === 0} onClick={() => setIsConfirming(true)}>
          {t.sms.send}
        </Button>
      </div>
      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-medium">{t.sms.preview}</h2>
        <p className="max-w-sm rounded-2xl rounded-bl-sm bg-primary/12 px-4 py-3 text-sm break-words whitespace-pre-wrap">
          {picked?.content ?? '…'}
        </p>
      </div>
      {isConfirming && (
        <ConfirmDialog
          title={t.sms.confirmTitle}
          confirmLabel={t.sms.send}
          pendingLabel={t.sms.sending}
          isPending={send.isPending}
          onConfirm={handleSend}
          onClose={() => setIsConfirming(false)}
        >
          {t.sms.confirmText(formatNumber(recipients))}
        </ConfirmDialog>
      )}
    </div>
  )
}

function getState(status: number | null): { label: string; tone: string } {
  if (status === APPROVED) return { label: t.sms.statuses.approved, tone: 'text-success' }
  if (status === 2) return { label: t.sms.statuses.rejected, tone: 'text-destructive' }
  if (status === -1) return { label: t.sms.statuses.missing, tone: 'text-destructive' }
  return { label: t.sms.statuses.pending, tone: 'text-warning' }
}

function Templates() {
  const templates = useSmsTemplates()
  const remove = useDeleteSmsTemplate()
  const canEdit = canEditSmsTemplates(useAuthStore((state) => state.user?.role))
  const [form, setForm] = React.useState<{ template?: SmsTemplate } | null>(null)
  const [deleting, setDeleting] = React.useState<{ item: SmsTemplate; name: string } | null>(null)

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t.sms.templatesHint}</p>
        {canEdit && (
          <Button onClick={() => setForm({})}>
            <Plus className="h-4 w-4" /> {t.sms.newTemplate}
          </Button>
        )}
      </div>
      <div className="rounded-xl border bg-card">
        <QueryState query={templates} />
        {templates.data?.length === 0 && <TableMessage title={t.sms.noTemplates} />}
        <ul className="divide-y">
          {templates.data?.map((template) => {
            const { label, tone } = getState(template.eskizStatus)
            return (
              <li key={template.id} className="flex items-start gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {template.name} <span className={cn('ml-2 text-xs', tone)}>{label}</span>
                  </p>
                  <p className="mt-1 text-sm break-words whitespace-pre-wrap text-muted-foreground">{template.content}</p>
                </div>
                {canEdit && (
                  <RowActions
                    onEdit={() => setForm({ template })}
                    onDelete={() => setDeleting({ item: template, name: template.name })}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </div>
      {form && <TemplateForm template={form.template} onClose={() => setForm(null)} />}
      <DeleteDialog mutation={remove} title={t.sms.deleteTitle} target={deleting} onClose={() => setDeleting(null)} />
    </section>
  )
}

const schema = z.object({
  name: z.string().trim().min(1, t.errors.name),
  content: z
    .string()
    .trim()
    .min(1, t.sms.textShort)
    .refine((text) => {
      const { length, max } = measureSms(text)
      return length <= max
    }, t.sms.textError),
})

function TemplateForm({ template, onClose }: { template?: SmsTemplate; onClose: () => void }) {
  const save = useSaveSmsTemplate()
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: template?.name ?? '', content: template?.content ?? '' } })
  const { length, max } = measureSms(useWatch({ control, name: 'content' }).trim())

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: template?.id, ...values },
      {
        onSuccess: () => {
          toast.success(template ? t.sms.updated : t.sms.added)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  )

  return (
    <FormDialog
      title={template ? t.sms.editTemplate : t.sms.newTemplate}
      description={t.sms.templatesHint}
      isPending={save.isPending}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Field id="template-name" label={t.shop.name} error={errors.name?.message} wide>
        <Input id="template-name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field id="template-text" label={t.sms.text} error={errors.content?.message} hint={t.sms.textHint(length, max)} wide>
        <Textarea id="template-text" rows={5} aria-invalid={!!errors.content} {...register('content')} />
      </Field>
    </FormDialog>
  )
}

function History({ projectId }: { projectId: number }) {
  const history = useSmsHistory(projectId)
  return (
    <div className="rounded-xl border bg-card">
      <QueryState query={history} />
      {history.data?.length === 0 && <TableMessage title={t.sms.noHistory} />}
      <ul className="divide-y">
        {history.data?.map((log) => (
          <li key={log.id} className="grid gap-x-4 gap-y-1 px-5 py-3 text-sm sm:grid-cols-[14rem_1fr_auto]">
            <div className="min-w-0">
              <p className="truncate font-medium">{fullName(log) || formatPhone(log.phone)}</p>
              <p className="text-xs text-muted-foreground">{formatPhone(log.phone)}</p>
            </div>
            <p className="min-w-0 break-words text-muted-foreground">{log.content}</p>
            <div className="sm:text-right">
              <p className={log.status === 'SENT' ? 'text-success' : 'text-destructive'}>
                {log.status === 'SENT' ? t.sms.delivered : t.sms.failed}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(log.createdAt)} {formatTime(log.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
