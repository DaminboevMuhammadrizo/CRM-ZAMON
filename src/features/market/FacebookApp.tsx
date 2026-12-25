import * as React from 'react'
import { ChevronRight, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Field, SelectField } from '@/components/common/FormDialog'
import { Button } from '@/components/ui/button'
import {
  getFacebookSignInUrl,
  useConnectFacebookPage,
  useDisconnectFacebook,
  useFacebookForms,
  useFacebookStatus,
  useSaveFacebookMapping,
  useSyncFacebookPages,
} from '@/hooks/useMarket'
import { useCurrentProject } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { FacebookAccount, FacebookForm, FacebookPage } from '@/types'
import { AppDialog, QueryState } from './AppDialog'

const showError = (error: unknown) => toast.error(getErrorMessage(error))

export function FacebookApp({ projectId, onClose }: { projectId: number; onClose: () => void }) {
  const [page, setPage] = React.useState<FacebookPage | null>(null)
  const [form, setForm] = React.useState<FacebookForm | null>(null)

  if (page && form) {
    return (
      <AppDialog title={form.name ?? form.externalFormId} description={t.facebook.mappingHint} onBack={() => setForm(null)} onClose={onClose}>
        <Mapping pageId={page.id} form={form} projectId={projectId} onSaved={() => setForm(null)} />
      </AppDialog>
    )
  }
  if (page) {
    return (
      <AppDialog title={page.name} description={t.facebook.steps[2]} onBack={() => setPage(null)} onClose={onClose}>
        <Forms pageId={page.id} onPick={setForm} />
      </AppDialog>
    )
  }
  const [name, text] = t.market.apps.facebook
  return (
    <AppDialog title={name} description={text} onClose={onClose}>
      <Accounts onPick={setPage} />
    </AppDialog>
  )
}

const POLL_EVERY = 3000
const POLL_FOR = 120_000
const describe = (accounts: FacebookAccount[]) => accounts.map(({ id, isActive }) => `${id}:${isActive}`).join()

/** Facebook signs in inside its own window and only the server learns the result, so the list is watched for a change. */
function useFacebookSignIn() {
  const { data, refetch } = useFacebookStatus()
  const [before, setBefore] = React.useState<string | null>(null)
  const popup = React.useRef<Window | null>(null)

  React.useEffect(() => {
    if (before === null) return
    const stopAt = Date.now() + POLL_FOR
    let isActive = true
    const timer = setInterval(async () => {
      const { data: status } = await refetch({ cancelRefetch: false })
      if (!isActive) return
      const isConnected = status !== undefined && describe(status.accounts) !== before
      if (!isConnected && Date.now() < stopAt) return
      isActive = false
      setBefore(null)
      if (isConnected) {
        popup.current?.close()
        toast.success(t.facebook.connected)
      }
    }, POLL_EVERY)
    return () => {
      isActive = false
      clearInterval(timer)
    }
  }, [before, refetch])

  const signIn = async () => {
    // Opened before the request: browsers block windows that do not come straight from a click.
    const opened = window.open('', 'fb-oauth', 'width=600,height=700')
    if (!opened) {
      toast.error(t.facebook.popupBlocked)
      return
    }
    popup.current = opened
    try {
      opened.location.href = await getFacebookSignInUrl()
      setBefore(describe(data?.accounts ?? []))
    } catch (error) {
      opened.close()
      toast.error(getErrorMessage(error, t.facebook.openFailed))
    }
  }
  return { signIn, isWaiting: before !== null }
}

function Accounts({ onPick }: { onPick: (page: FacebookPage) => void }) {
  const status = useFacebookStatus()
  const { signIn, isWaiting } = useFacebookSignIn()
  const sync = useSyncFacebookPages()
  const connect = useConnectFacebookPage()
  const disconnect = useDisconnectFacebook()
  const [leaving, setLeaving] = React.useState<FacebookAccount | null>(null)
  if (!status.data) return <QueryState query={status} />

  const { accounts } = status.data
  const waiting = isWaiting && (
    <p role="status" className="rounded-lg bg-primary/10 px-3 py-2 text-sm">
      {t.facebook.signInWindow}
    </p>
  )
  if (accounts.length === 0) {
    return (
      <div className="space-y-5">
        <ol className="space-y-3">
          {t.facebook.steps.map((step, index) => (
            <li key={step} className="flex items-center gap-3 text-sm">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/12 font-semibold text-primary">{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        {waiting}
        <Button size="lg" onClick={signIn}>
          {t.facebook.connect}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {waiting}
      {accounts.map((account) => (
        <section key={account.id} className="rounded-lg border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <div className="min-w-0">
              <h3 className="truncate font-medium">{account.externalName ?? account.externalId}</h3>
              <p className={cn('text-xs', account.isActive ? 'text-success' : 'text-destructive')}>
                {account.isActive ? t.facebook.accountOn : t.facebook.accountOff}
              </p>
            </div>
            {account.isActive ? (
              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setLeaving(account)}>
                {t.facebook.disconnect}
              </Button>
            ) : (
              <Button size="sm" onClick={signIn}>
                {t.facebook.connect}
              </Button>
            )}
          </div>
          {account.pages.length === 0 ? (
            <p className="px-4 py-5 text-sm text-muted-foreground">{t.facebook.noPages}</p>
          ) : (
            <ul className="divide-y">
              {account.pages.map((page) => (
                <li key={page.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{page.name}</p>
                    <p className="text-xs text-muted-foreground">{t.facebook.formCount(page.formCount)}</p>
                  </div>
                  {page.subscribed ? (
                    <Button variant="outline" size="sm" onClick={() => onPick(page)}>
                      {t.facebook.forms} <ChevronRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!account.isActive || connect.isPending}
                      onClick={() =>
                        connect.mutate(page, {
                          onSuccess: () => toast.success(t.facebook.pageConnected(page.name)),
                          onError: showError,
                        })
                      }
                    >
                      {t.facebook.connectPage}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={signIn}>
          <Plus className="h-4 w-4" /> {t.facebook.addAccount}
        </Button>
        <Button
          variant="ghost"
          disabled={sync.isPending}
          onClick={() => sync.mutate(undefined, { onSuccess: () => toast.success(t.facebook.pagesRefreshed), onError: showError })}
        >
          <RefreshCw className={cn('h-4 w-4', sync.isPending && 'animate-spin')} /> {t.facebook.refreshPages}
        </Button>
      </div>
      {leaving && (
        <ConfirmDialog
          title={t.facebook.disconnectTitle}
          confirmLabel={t.facebook.disconnect}
          destructive
          isPending={disconnect.isPending}
          onClose={() => setLeaving(null)}
          onConfirm={() =>
            disconnect.mutate(leaving, {
              onSuccess: () => {
                toast.success(t.facebook.disconnected)
                setLeaving(null)
              },
              onError: showError,
            })
          }
        >
          {t.facebook.disconnectText}
        </ConfirmDialog>
      )}
    </div>
  )
}

function Forms({ pageId, onPick }: { pageId: number; onPick: (form: FacebookForm) => void }) {
  const forms = useFacebookForms(pageId)
  if (!forms.data) return <QueryState query={forms} />
  if (forms.data.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{t.facebook.noForms}</p>
  return (
    <ul className="divide-y rounded-lg border">
      {forms.data.map((form) => (
        <li key={form.externalFormId}>
          <button
            type="button"
            onClick={() => onPick(form)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 flex-1 truncate font-medium">{form.name ?? form.externalFormId}</span>
            {form.active && form.projectId !== null && <span className="text-xs text-success">{t.facebook.formConnected}</span>}
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
}

const SKIP = 'SKIP'
const FALLBACK = 'OTHER'
/** Names Facebook gives to its standard questions. */
const GUESSES: Record<string, string> = {
  full_name: 'FIRST_NAME',
  first_name: 'FIRST_NAME',
  last_name: 'LAST_NAME',
  phone_number: 'PHONE',
  work_phone_number: 'EXTRA_PHONE',
  street_address: 'ADDRESS',
  city: 'ADDRESS',
  state: 'ADDRESS',
  country: 'ADDRESS',
  post_code: 'ADDRESS',
  zip_code: 'ADDRESS',
  date_of_birth: 'BIRTH_DATE',
}
const fieldOptions = [
  ...Object.entries(t.facebook.fields).map(([value, label]) => ({ value, label })),
  { value: SKIP, label: t.facebook.skip },
]

interface MappingProps {
  pageId: number
  form: FacebookForm
  projectId: number
  onSaved: () => void
}

function Mapping({ pageId, form, projectId, onSaved }: MappingProps) {
  const { projects } = useCurrentProject()
  const save = useSaveFacebookMapping()
  const saved = form.fieldMapping && Object.keys(form.fieldMapping).length > 0 ? form.fieldMapping : null
  const [target, setTarget] = React.useState(String(form.projectId ?? projectId))
  const [mapping, setMapping] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(form.facebookQuestions.map(({ key }) => [key, saved ? (saved[key] ?? SKIP) : (GUESSES[key] ?? FALLBACK)]))
  )
  if (form.facebookQuestions.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{t.facebook.noQuestions}</p>

  const hasPhone = Object.values(mapping).includes('PHONE')
  const handleSave = () =>
    save.mutate(
      {
        pageId,
        formId: form.externalFormId,
        projectId: Number(target),
        fieldMapping: Object.fromEntries(Object.entries(mapping).filter(([, field]) => field !== SKIP)),
      },
      {
        onSuccess: () => {
          toast.success(t.facebook.mapped)
          onSaved()
        },
        onError: showError,
      }
    )

  return (
    <div className="space-y-5">
      <Field id="mapping-project" label={t.nav.project}>
        <SelectField
          id="mapping-project"
          value={target}
          onChange={setTarget}
          options={projects.map((project) => ({ value: String(project.id), label: project.name }))}
        />
      </Field>
      <ul className="space-y-2 border-t pt-4">
        {form.facebookQuestions.map(({ key, label }) => (
          <li key={key} className="grid items-center gap-1 sm:grid-cols-2 sm:gap-4">
            <label htmlFor={`question-${key}`} className="text-sm break-words">
              {label || key}
            </label>
            <SelectField
              id={`question-${key}`}
              value={mapping[key]}
              onChange={(value) => setMapping({ ...mapping, [key]: value })}
              options={fieldOptions}
            />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-end gap-3">
        {!hasPhone && <p className="text-sm text-destructive">{t.facebook.needPhone}</p>}
        <Button disabled={!hasPhone || save.isPending} onClick={handleSave}>
          {save.isPending ? t.saving : t.save}
        </Button>
      </div>
    </div>
  )
}
