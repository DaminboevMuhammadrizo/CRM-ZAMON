import * as React from 'react'
import {
  Bot,
  Boxes,
  CalendarDays,
  ChartColumn,
  Facebook,
  Gauge,
  Mail,
  MessageCircle,
  MessageSquareText,
  NotebookText,
  Phone,
  Search,
  Send,
  Sheet,
  ShoppingBag,
  Shuffle,
  Slack,
  Video,
  Webhook,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ProjectGate } from '@/components/common/ProjectGate'
import { TableMessage } from '@/components/common/ResourceTable'
import { Segmented } from '@/components/common/Segmented'
import { Page } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DistributionApp } from '@/features/market/DistributionApp'
import { FacebookApp } from '@/features/market/FacebookApp'
import { LimitApp } from '@/features/market/LimitApp'
import { SheetsApp } from '@/features/market/SheetsApp'
import { ShopApp } from '@/features/market/ShopApp'
import { useDailyLimit, useDistribution, useFacebookStatus, useProducts, useSheets } from '@/hooks/useMarket'
import { useCurrentProject } from '@/hooks/useQueries'
import { t } from '@/i18n'
import { canManageIntegrations } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

type AppKey = keyof typeof t.market.apps
type State = keyof typeof t.market.states

interface Status {
  state: State
  detail?: string
}

const ICONS: Record<AppKey, [icon: LucideIcon, color: string]> = {
  facebook: [Facebook, '#1877f2'],
  sheets: [Sheet, '#15803d'],
  distribution: [Shuffle, '#7c3aed'],
  limit: [Gauge, '#c2410c'],
  shop: [ShoppingBag, '#be185d'],
  sms: [MessageSquareText, '#0f766e'],
  analytics: [ChartColumn, '#2563eb'],
  telegram: [Send, '#0284c7'],
  whatsapp: [MessageCircle, '#15803d'],
  calls: [Phone, '#0f766e'],
  calendar: [CalendarDays, '#2563eb'],
  gmail: [Mail, '#dc2626'],
  ai: [Bot, '#7c3aed'],
  zoom: [Video, '#2563eb'],
  slack: [Slack, '#6b21a8'],
  zapier: [Zap, '#c2410c'],
  webhook: [Webhook, '#475569'],
  notion: [NotebookText, '#475569'],
  hubspot: [Boxes, '#c2410c'],
}
const MANAGED: AppKey[] = ['facebook', 'sheets', 'distribution', 'limit']
const LINKS: Partial<Record<AppKey, string>> = { sms: '/market/sms', analytics: '/analytics' }

/** The switches of the working apps; everything that is not here is still to come. */
function useAppStatuses(projectId: number | undefined): Partial<Record<AppKey, Status>> {
  const canManage = canManageIntegrations(useAuthStore((state) => state.user?.role))
  const facebook = useFacebookStatus(canManage)
  const sheets = useSheets(projectId, canManage)
  const distribution = useDistribution(projectId, canManage)
  const daily = useDailyLimit(projectId, canManage)
  const products = useProducts()

  const read = <T,>(query: { data?: T; error: unknown }, toStatus: (data: T) => Status): Status =>
    query.data !== undefined ? toStatus(query.data) : { state: query.error ? 'error' : 'loading' }

  const open: Partial<Record<AppKey, Status>> = {
    shop: read(products, ({ length }) => ({ state: length > 0 ? 'on' : 'off', detail: length > 0 ? t.market.products(length) : undefined })),
    sms: { state: 'ready' },
    analytics: { state: 'ready' },
  }
  if (!canManage) return open
  return {
    facebook: read(facebook, ({ connected, accounts }) => {
      const pages = accounts.flatMap((account) => account.pages).filter((page) => page.subscribed).length
      return {
        state: connected ? 'on' : accounts.length > 0 ? 'paused' : 'off',
        detail: pages > 0 ? t.market.pagesConnected(pages) : undefined,
      }
    }),
    sheets: read(sheets, (list) => ({
      state: list.some((sheet) => sheet.isActive) ? 'on' : list.length > 0 ? 'paused' : 'off',
      detail: list.map((sheet) => sheet.sheetName).join(', ') || undefined,
    })),
    distribution: read(distribution, (config) => {
      if (!config) return { state: 'off' }
      const managers = config.participants.filter((participant) => participant.isActive).length
      return {
        state: config.isActive ? 'on' : 'paused',
        detail: managers > 0 ? t.market.toManagers(managers) : t.market.noManagers,
      }
    }),
    limit: read(daily, ({ limit, count }) =>
      limit ? { state: 'on', detail: t.market.perDay(limit, count) } : { state: 'off' }
    ),
    ...open,
  }
}

const TONES: Record<State, string> = {
  on: 'bg-success/12 text-success',
  ready: 'bg-primary/12 text-primary',
  paused: 'bg-warning/12 text-warning',
  error: 'bg-destructive/12 text-destructive',
  off: 'bg-muted text-muted-foreground',
  loading: 'bg-muted text-muted-foreground',
  soon: 'bg-muted text-muted-foreground',
}
const isInstalled = (status?: Status) => status !== undefined && ['on', 'ready', 'paused'].includes(status.state)

export function MarketPage() {
  const { projectId } = useCurrentProject()
  const role = useAuthStore((state) => state.user?.role)
  const statuses = useAppStatuses(projectId)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = React.useState('')
  const [tab, setTab] = React.useState<'all' | 'installed'>('all')

  const visible = (Object.keys(t.market.apps) as AppKey[]).filter((key) => canManageIntegrations(role) || !MANAGED.includes(key))
  const installed = visible.filter((key) => isInstalled(statuses[key]))
  const words = search.trim().toLowerCase()
  const shown = (tab === 'installed' ? installed : visible).filter((key) => t.market.apps[key].join(' ').toLowerCase().includes(words))

  const opened = params.get('app')
  const open = (key: AppKey) => {
    const link = LINKS[key]
    if (link) navigate(link)
    else setParams({ app: key })
  }
  const close = () => setParams({}, { replace: true })

  return (
    <Page
      title={t.market.title}
      tools={
        <div className="relative min-w-0 flex-1 md:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t.market.searchPlaceholder}
            placeholder={t.market.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
      }
    >
      <ProjectGate>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">{t.market.text}</p>
          <Segmented
            label={t.market.title}
            options={[
              { value: 'all', label: t.market.all },
              { value: 'installed', label: t.market.installed(installed.length) },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
        {shown.length === 0 ? (
          <TableMessage title={words ? t.nothingFound : t.market.noInstalled} text={words ? t.tryAnother : undefined} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((key) => (
              <AppCard key={key} app={key} status={statuses[key] ?? { state: 'soon' }} onOpen={() => open(key)} />
            ))}
          </ul>
        )}
      </ProjectGate>
      {projectId !== undefined && opened && visible.includes(opened as AppKey) && (
        <OpenApp key={projectId} app={opened as AppKey} projectId={projectId} onClose={close} />
      )}
    </Page>
  )
}

function OpenApp({ app, projectId, onClose }: { app: AppKey; projectId: number; onClose: () => void }) {
  switch (app) {
    case 'facebook':
      return <FacebookApp projectId={projectId} onClose={onClose} />
    case 'sheets':
      return <SheetsApp projectId={projectId} onClose={onClose} />
    case 'distribution':
      return <DistributionApp projectId={projectId} onClose={onClose} />
    case 'limit':
      return <LimitApp projectId={projectId} onClose={onClose} />
    case 'shop':
      return <ShopApp onClose={onClose} />
    default:
      return null
  }
}

function AppCard({ app, status, onOpen }: { app: AppKey; status: Status; onOpen: () => void }) {
  const [name, text] = t.market.apps[app]
  const [Icon, color] = ICONS[app]
  const isSoon = status.state === 'soon'
  const action =
    app in LINKS || app === 'shop' ? t.open : status.state === 'off' || status.state === 'loading' ? t.market.connect : t.market.configure

  return (
    <li className={cn('flex flex-col rounded-xl border bg-card p-5', !isSoon && 'transition-shadow hover:shadow-md')}>
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn('grid h-11 w-11 place-items-center rounded-lg text-white', isSoon && 'opacity-60')}
          style={{ backgroundColor: color }}
          aria-hidden="true"
        >
          <Icon className="h-5.5 w-5.5" />
        </span>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', TONES[status.state])}>{t.market.states[status.state]}</span>
      </div>
      <h2 className="mt-3 font-semibold">{name}</h2>
      <p className="mt-1 flex-1 text-sm text-muted-foreground">{text}</p>
      {!isSoon && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm" title={status.detail}>
            {status.detail}
          </span>
          <Button variant={status.state === 'off' ? 'default' : 'outline'} size="sm" className="shrink-0" aria-label={`${name}: ${action}`} onClick={onOpen}>
            {action}
          </Button>
        </div>
      )}
    </li>
  )
}
