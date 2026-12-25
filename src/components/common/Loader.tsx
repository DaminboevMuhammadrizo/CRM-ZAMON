import { t } from '@/i18n'
import { cn } from '@/lib/utils'

/** Appears after a moment, so quick loads do not flash it. */
export function Loader({ className }: { className?: string }) {
  return (
    <div role="status" className={cn('flex animate-late flex-col items-center justify-center gap-2 py-6 text-sm text-muted-foreground', className)}>
      <img src="/loading.svg" alt="" className="h-28 w-36" />
      {t.loading}
    </div>
  )
}
