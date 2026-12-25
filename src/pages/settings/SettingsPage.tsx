import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Page } from '@/components/layout'
import { t } from '@/i18n'
import { manageableRoles } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

const sections = [
  { to: '/settings/users', label: t.settings.users },
  { to: '/settings/projects', label: t.settings.projects },
  { to: '/settings/pipeline', label: t.settings.pipeline },
  { to: '/settings/lead-sources', label: t.settings.sources },
  { to: '/settings/appearance', label: t.settings.appearance },
]

export function SettingsPage() {
  const role = useAuthStore((state) => state.user?.role)
  const { pathname } = useLocation()
  const canManageUsers = role !== undefined && manageableRoles[role].length > 0
  const visible = sections.filter((section) => canManageUsers || section.to !== '/settings/users')

  if (!visible.some((section) => section.to === pathname)) return <Navigate to={visible[0].to} replace />

  return (
    <Page title={t.settings.title}>
      <nav className="no-snow flex gap-6 overflow-x-auto border-b" aria-label={t.settings.sections}>
        {visible.map((section) => (
          <NavLink
            key={section.to}
            to={section.to}
            className={({ isActive }) =>
              cn(
                'whitespace-nowrap border-b-2 pb-2.5 text-sm font-medium focus-visible:outline-none focus-visible:text-primary',
                isActive ? 'border-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              )
            }
          >
            {section.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </Page>
  )
}
