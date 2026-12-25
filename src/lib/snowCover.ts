const KEY = 'prohome-snow'
const MINUTE = 60_000
/** Work that melts the deepest snow, and time away that brings it back. */
const MELT_TIME = 120 * MINUTE
const GROW_TIME = 48 * 60 * MINUTE
const MAX_HEIGHT = 12

interface Cover {
  /** 0 is bare, 1 is the deepest. */
  depth: number
  /** When the depth was last worked out. */
  at: number
}

function read(): Cover {
  try {
    const { depth, at } = JSON.parse(localStorage.getItem(KEY) ?? '')
    if (Number.isFinite(depth) && Number.isFinite(at)) return { depth, at }
  } catch {
    // Nothing saved yet, or blocked storage.
  }
  return { depth: 0.35, at: Date.now() }
}

/** Melts the snow for the time worked and lets it grow for the rest. */
export function nextDepth({ depth, at }: Cover, now: number, worked: boolean): number {
  const passed = Math.max(0, now - at)
  // Someone back from a break did not work through all of it.
  const work = worked ? Math.min(passed, MINUTE) : 0
  const grown = Math.min(1, depth + (passed - work) / GROW_TIME)
  return Math.max(0, grown - work / MELT_TIME)
}

/** Keeps the snow lying on cards and lines up to date. Returns the clean-up. */
export function startSnowCover(): () => void {
  const root = document.documentElement
  let worked = false

  const update = () => {
    const now = Date.now()
    // Read again every time: another tab may have melted some.
    const depth = nextDepth(read(), now, worked)
    worked = false
    try {
      localStorage.setItem(KEY, JSON.stringify({ depth, at: now }))
    } catch {
      // The snow just stays as it is.
    }
    // Whole pixels, so the page is repainted only a few times a day.
    const height = Math.round(depth * MAX_HEIGHT)
    if (height) root.style.setProperty('--snow', `${height}px`)
    root.toggleAttribute('data-snowy', height > 0)
  }
  const onWork = () => {
    worked = true
  }

  update()
  const timer = setInterval(update, MINUTE)
  const events = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const
  events.forEach((name) => window.addEventListener(name, onWork, { passive: true }))
  window.addEventListener('pagehide', update)
  return () => {
    clearInterval(timer)
    events.forEach((name) => window.removeEventListener(name, onWork))
    window.removeEventListener('pagehide', update)
    root.removeAttribute('data-snowy')
  }
}
