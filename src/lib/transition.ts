import { flushSync } from 'react-dom'

const pointer = { x: window.innerWidth / 2, y: 0 }
window.addEventListener(
  'pointerdown',
  ({ clientX, clientY }) => {
    pointer.x = clientX
    pointer.y = clientY
  },
  { capture: true, passive: true }
)

let latest: ViewTransition | undefined

/** Changes the look smoothly: `reveal` spreads from where the person clicked, `fade` blends the whole page. */
export function animateChange(change: () => void, kind: 'reveal' | 'fade' = 'reveal') {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  const { dataset, style } = document.documentElement
  style.setProperty('--reveal-x', `${pointer.x}px`)
  style.setProperty('--reveal-y', `${pointer.y}px`)
  dataset.change = kind
  const transition = document.startViewTransition(() => flushSync(change))
  latest = transition
  transition.finished.finally(() => {
    // A quick second change has already started its own.
    if (latest === transition) delete dataset.change
  })
}
