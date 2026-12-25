import * as React from 'react'
import { BACKGROUNDS, SIZES, useAppearanceStore } from '@/store/appearanceStore'

/** Applies the look chosen in Settings and draws the page background. */
export function Background() {
  const { accent, size, background, image, transparency, blur, dim } = useAppearanceStore()
  const picture = background === 'image' ? image && `url("${image}")` : BACKGROUNDS[background]

  React.useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.accent = accent
    root.style.fontSize = `${SIZES[size]}px`
    root.style.setProperty('--glass', picture ? String(1 - transparency / 100) : '1')
  }, [accent, size, picture, transparency])

  if (!picture) return null
  // One blurred layer behind everything costs far less than blurring behind every card.
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div
        className="absolute -inset-10 bg-cover bg-center"
        style={{ backgroundImage: picture, filter: blur ? `blur(${blur}px)` : undefined }}
      />
      <div className="absolute inset-0 bg-background" style={{ opacity: dim / 100 }} />
    </div>
  )
}
