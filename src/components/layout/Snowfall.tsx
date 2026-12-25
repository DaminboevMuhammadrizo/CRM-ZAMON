import type { CSSProperties } from 'react'
import { useAppearanceStore } from '@/store/appearanceStore'

const COUNT = 18

/** One arm pointing up from the middle of a 24 × 24 box; a flake is six of them. */
const ARMS = [
  'M0 0V-11M0-4L-2.6-6.6M0-4L2.6-6.6M0-7.4L-2.2-9.6M0-7.4L2.2-9.6',
  'M0 0V-11M0-5.5L-3.4-8.4M0-5.5L3.4-8.4M0-2.6L-1.6-4M0-2.6L1.6-4',
  'M0 0V-10.5M-1.7-10.5H1.7M0-6L-2.8-8M0-6L2.8-8M-2-3.5L0-4.6L2-3.5',
]
const TURNS = [0, 60, 120, 180, 240, 300]

// Few, small and moved by the browser alone: a full-screen canvas or layer would slow weak computers down.
const flakes = Array.from({ length: COUNT }, (_, index) => {
  // Mostly small, far away flakes and a few near ones, which fall faster.
  const size = 11 + Math.random() ** 2 * 12
  const duration = 44 - size + Math.random() * 8
  return {
    arm: ARMS[index % ARMS.length],
    style: {
      width: size,
      height: size,
      left: `${((index + Math.random()) / COUNT) * 100}%`,
      opacity: 0.45 + Math.random() * 0.4,
      animationDuration: `${duration}s`,
      // Starts in the middle of the fall, so the sky is never empty.
      animationDelay: `${-Math.random() * duration}s`,
      '--sway': `${Math.random() * 70 - 35}px`,
      '--spin': `${Math.random() * 720 - 360}deg`,
    } as CSSProperties,
  }
})

export function Snowfall() {
  const isOn = useAppearanceStore((state) => state.snowfall)
  if (!isOn) return null
  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map(({ arm, style }, index) => (
        <i key={index} style={style}>
          <svg viewBox="-12 -12 24 24">
            {TURNS.map((turn) => (
              <path key={turn} d={arm} transform={`rotate(${turn})`} />
            ))}
          </svg>
        </i>
      ))}
    </div>
  )
}
