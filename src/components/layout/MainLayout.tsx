import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Outlet } from 'react-router-dom'
import { Loader } from '@/components/common/Loader'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import { useLayoutStore } from '@/store/layoutStore'
import { Sidebar } from './Sidebar'

export function MainLayout() {
  const { sidebarExpanded, menuOpen, setMenuOpen } = useLayoutStore()

  return (
    <div className="flex h-dvh">
      <aside className={cn('hidden shrink-0 lg:block dark:border-r', sidebarExpanded ? 'w-64' : 'w-26')}>
        <Sidebar expanded={sidebarExpanded} />
      </aside>

      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 animate-fade bg-black/50 lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 animate-fade bg-background outline-none lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">{t.nav.menu}</DialogPrimitive.Title>
            <Sidebar expanded onNavigate={() => setMenuOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <main className="min-w-0 flex-1">
        {/* Pages load on demand; the shell stays in place meanwhile. */}
        <React.Suspense fallback={<Loader className="h-full" />}>
          <Outlet />
        </React.Suspense>
      </main>
    </div>
  )
}
