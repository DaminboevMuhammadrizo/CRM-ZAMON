import {
  Building2,
  ChartColumn,
  ChevronsLeft,
  ChevronsRight,
  House,
  ListChecks,
  Settings,
  SquareKanban,
  Store,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { UserAvatar } from '@/components/common/UserAvatar'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useLayoutStore } from '@/store/layoutStore'

const navigation = [
  { name: t.nav.dashboard, href: '/dashboard', icon: House },
  { name: t.nav.leads, href: '/leads', icon: SquareKanban },
  { name: t.nav.tasks, href: '/tasks', icon: ListChecks },
  { name: t.nav.analytics, href: '/analytics', icon: ChartColumn },
  { name: t.nav.market, href: '/market', icon: Store },
  { name: t.nav.settings, href: '/settings', icon: Settings },
]

const itemClass = (expanded: boolean) =>
  cn(
    'flex w-full rounded-xl font-medium transition-colors hover:bg-sidebar-accent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    expanded
      ? 'h-12 items-center gap-3.5 px-3.5 text-base'
      : 'h-[4.25rem] flex-col items-center justify-center gap-1.5 text-[0.8125rem] leading-none'
  )
const smallItemClass = (expanded: boolean) => cn(itemClass(expanded), !expanded && 'h-14 text-xs')

interface SidebarProps {
  expanded: boolean
  /** Set in the mobile drawer, which closes on navigation and cannot be collapsed. */
  onNavigate?: () => void
}

export function Sidebar({ expanded, onNavigate }: SidebarProps) {
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar)
  const ToggleIcon = expanded ? ChevronsLeft : ChevronsRight

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-sidebar px-2 text-sidebar-foreground">
      <div className={cn('flex h-16 shrink-0 items-center gap-3 text-lg font-semibold text-white', expanded ? 'px-3' : 'justify-center')}>
        <Building2 className="h-8 w-8 shrink-0" aria-hidden="true" />
        <span className={cn(!expanded && 'sr-only')}>ProHome</span>
      </div>

      <nav className="space-y-1 py-2" aria-label={t.nav.main}>
        {navigation.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            onClick={onNavigate}
            className={({ isActive }) => cn(itemClass(expanded), isActive && 'bg-sidebar-accent text-white')}
          >
            <item.icon className="h-6 w-6 shrink-0" aria-hidden="true" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-1 border-t border-white/10 py-2">
        {!onNavigate && (
          <button type="button" className={smallItemClass(expanded)} onClick={toggleSidebar} aria-expanded={expanded}>
            <ToggleIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {expanded ? t.nav.collapse : t.nav.expand}
          </button>
        )}
        <ProfileLink expanded={expanded} onClick={onNavigate} />
      </div>
    </div>
  )
}

function ProfileLink({ expanded, onClick }: { expanded: boolean; onClick?: () => void }) {
  const user = useAuthStore((state) => state.user)
  if (!user) return null

  return (
    <NavLink
      to="/profile"
      onClick={onClick}
      className={({ isActive }) => cn(itemClass(expanded), expanded && 'h-14', isActive && 'bg-sidebar-accent text-white')}
    >
      <UserAvatar user={user} className="h-9 w-9" />
      {expanded ? (
        <span className="min-w-0 text-left">
          <span className="block truncate text-sm">{user.fullName || user.email}</span>
          <span className="block truncate text-xs font-normal opacity-80">{t.roles[user.role]}</span>
        </span>
      ) : (
        t.nav.profile
      )}
    </NavLink>
  )
}
