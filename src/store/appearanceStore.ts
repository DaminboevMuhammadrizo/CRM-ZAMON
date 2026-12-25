import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const ACCENTS = {
  blue: '#2563eb',
  violet: '#7c3aed',
  teal: '#0f766e',
  rose: '#be123c',
  orange: '#c2410c',
} as const

/** Soft gradients that work under both light and dark surfaces. */
export const BACKGROUNDS = {
  none: '',
  sky: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 55%, #a78bfa 100%)',
  dawn: 'linear-gradient(135deg, #fb923c 0%, #f472b6 50%, #818cf8 100%)',
  mint: 'linear-gradient(135deg, #34d399 0%, #22d3ee 55%, #3b82f6 100%)',
  dusk: 'linear-gradient(135deg, #1e3a8a 0%, #7e22ce 55%, #db2777 100%)',
} as const

export const SIZES = { small: 14, normal: 16, large: 20 } as const

const defaults = {
  accent: 'blue' as keyof typeof ACCENTS,
  size: 'normal' as keyof typeof SIZES,
  background: 'none' as keyof typeof BACKGROUNDS | 'image',
  /** Percent. */
  transparency: 30,
  /** Pixels. */
  blur: 6,
  /** Percent of the page colour laid over the background, which keeps text on it readable. */
  dim: 55,
  snowfall: true,
  /** Snow on leads and tasks nobody has taken care of for a while. */
  snowdrifts: true,
}

type Settings = typeof defaults

interface AppearanceState extends Settings {
  /** The uploaded photo as a data URL. */
  image: string | null
  update: (changes: Partial<Settings>) => void
  /** Returns false when the browser has no room for the photo. */
  setImage: (image: string | null) => boolean
  reset: () => void
}

// Kept apart from the other settings, so moving a slider does not rewrite the whole photo.
const IMAGE_KEY = 'prohome-background'

function readImage(): string | null {
  try {
    return localStorage.getItem(IMAGE_KEY)
  } catch {
    return null
  }
}

export const useAppearanceStore = create<AppearanceState>()(
  persist(
    (set) => ({
      ...defaults,
      image: readImage(),
      update: (changes) => set(changes),
      setImage: (image) => {
        try {
          if (image) localStorage.setItem(IMAGE_KEY, image)
          else localStorage.removeItem(IMAGE_KEY)
        } catch {
          return false
        }
        set({ image, background: image ? 'image' : 'none' })
        return true
      },
      reset: () => {
        localStorage.removeItem(IMAGE_KEY)
        set({ ...defaults, image: null })
      },
    }),
    {
      name: 'prohome-appearance',
      partialize: ({ accent, size, background, transparency, blur, dim, snowfall, snowdrifts }) => ({
        accent,
        size,
        background,
        transparency,
        blur,
        dim,
        snowfall,
        snowdrifts,
      }),
    }
  )
)
