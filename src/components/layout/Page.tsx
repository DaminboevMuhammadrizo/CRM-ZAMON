import type { ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { t } from '@/i18n'
import { useCurrentProject } from '@/hooks/useQueries'
import { cn } from '@/lib/utils'
import { useLayoutStore } from '@/store/layoutStore'
import { useProjectStore } from '@/store/projectStore'

interface PageProps {
  title: string
  /** Search and filters, next to the title. */
  tools?: ReactNode
  actions?: ReactNode
  /** The content fills the window and scrolls by itself, like a board. */
  flush?: boolean
  children: ReactNode
}

export function Page({ title, tools, actions, flush, children }: PageProps) {
  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b bg-card px-3 py-2 sm:px-5">
        <MenuButton />
        <h1 className="sr-only text-lg font-semibold sm:not-sr-only">{title}</h1>
        <ProjectPicker />
        {tools && <div className="order-last flex w-full min-w-0 gap-2 md:order-none md:w-auto md:flex-1">{tools}</div>}
        {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
      </header>
      <div className={cn('min-h-0 flex-1', !flush && 'overflow-y-auto')}>
        {flush ? <div className="h-full animate-enter">{children}</div> : <div className="mx-auto max-w-7xl animate-enter space-y-6 px-4 py-6 sm:px-6">{children}</div>}
      </div>
    </div>
  )
}

export function MenuButton() {
  const setMenuOpen = useLayoutStore((state) => state.setMenuOpen)
  return (
    <Button variant="ghost" size="icon" className="-ml-1 shrink-0 lg:hidden" onClick={() => setMenuOpen(true)} aria-label={t.nav.openMenu}>
      <Menu className="h-5 w-5" />
    </Button>
  )
}

function ProjectPicker() {
  const { projects, project } = useCurrentProject()
  const setProjectId = useProjectStore((state) => state.setProjectId)
  if (!project) return null

  return (
    <Select value={String(project.id)} onValueChange={(value) => setProjectId(Number(value))}>
      <SelectTrigger className="w-40 min-w-0 sm:w-48" aria-label={t.nav.project}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {projects.map((item) => (
          <SelectItem key={item.id} value={String(item.id)}>
            {item.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
