import type { CSSProperties } from 'react'
import { useAppearanceStore } from '@/store/appearanceStore'

const COUNT = 32

// Few, small and moved by the browser alone: a full-screen canvas or layer would slow weak computers down.
const flakes = Array.from({ length: COUNT }, (_, index) => {
  const size = 3 + Math.random() * 5
  const duration = 38 - size * 2.5 + Math.random() * 8
  return {
    width: size,
    height: size,
    left: `${((index + Math.random()) / COUNT) * 100}%`,
    opacity: 0.35 + Math.random() * 0.4,
    animationDuration: `${duration}s`,
    // Starts in the middle of the fall, so the sky is never empty.
    animationDelay: `${-Math.random() * duration}s`,
    '--sway': `${Math.random() * 80 - 40}px`,
  } as CSSProperties
})

export function Snowfall() {
  const isOn = useAppearanceStore((state) => state.snowfall)
  if (!isOn) return null
  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </div>
  )
}
