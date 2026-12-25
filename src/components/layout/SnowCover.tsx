import * as React from 'react'
import { startSnowCover } from '@/lib/snowCover'
import { useAppearanceStore } from '@/store/appearanceStore'

/** Snow on cards and lines: grows while nobody is here, melts with work. Drawn in index.css. */
export function SnowCover() {
  const isOn = useAppearanceStore((state) => state.snowdrifts)
  React.useEffect(() => (isOn ? startSnowCover() : undefined), [isOn])
  return null
}
