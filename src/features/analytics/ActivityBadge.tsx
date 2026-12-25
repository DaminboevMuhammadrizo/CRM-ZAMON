import { t } from '@/i18n'
import { cn } from '@/lib/utils'
import type { ManagerStatistics } from '@/types'

const TONES = {
  ACTIVE: 'bg-success/12 text-success',
  AVERAGE: 'bg-warning/12 text-warning',
  PASSIVE: 'bg-destructive/12 text-destructive',
}

export function ActivityBadge({ activity }: { activity: ManagerStatistics['activity'] }) {
  return (
    <span
      title={t.managers.activeDays(activity.activeDays, activity.totalDays)}
      className={cn('inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', TONES[activity.level])}
    >
      {t.managers.levels[activity.level]}
    </span>
  )
}
