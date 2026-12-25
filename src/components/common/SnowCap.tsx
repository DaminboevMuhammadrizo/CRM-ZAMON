import { t } from '@/i18n'
import { getSnowLevel } from '@/lib/snow'
import { useAppearanceStore } from '@/store/appearanceStore'

/** Pixels, by level. */
const HEIGHTS = [0, 9, 14, 20, 27]
// Rounded heaps with an uneven lower edge that hangs over the card.
const DRIFTS = [
  'M3 21C-2 14 8 11 18 11 26 3 46 2 58 8 70 4 84 5 92 9 108 0 138 0 152 8 166 5 178 6 188 10 204 3 230 2 244 9 258 6 276 6 282 12 294 12 302 16 297 21 292 26 284 22 276 23 268 29 258 28 252 23 230 22 216 22 206 23 200 27 192 27 186 23 160 21 132 22 116 23 108 31 96 30 90 23 70 21 52 22 40 23 32 27 22 27 18 23 12 24 6 25 3 21z',
  'M3 21C-2 15 6 12 16 13 30 6 48 6 62 10 78 2 104 0 124 6 138 4 150 6 160 9 180 1 212 0 232 7 248 5 268 7 280 13 292 13 302 16 297 21 290 25 280 22 268 23 246 21 232 23 226 28 216 30 208 28 202 23 180 21 162 22 152 23 146 28 136 28 130 23 104 21 84 22 72 23 64 30 52 30 46 23 34 21 24 22 16 23 10 25 6 25 3 21z',
  'M3 21C-2 14 8 12 20 13 34 9 50 8 64 11 82 6 98 5 112 9 128 1 162 0 180 7 196 4 208 5 218 9 236 3 262 3 276 11 290 11 302 15 297 21 293 26 286 25 282 23 274 22 266 22 258 23 252 30 240 31 234 23 206 21 184 22 166 23 158 27 150 27 144 23 118 21 96 22 80 23 72 28 62 28 56 23 40 21 26 22 16 24 10 25 5 25 3 21z',
]

/** Snow on top of a card: the longer nobody took care of it, the deeper. */
export function SnowCap({ days, seed }: { days: number | null; seed: number }) {
  const isOn = useAppearanceStore((state) => state.snowdrifts)
  const level = getSnowLevel(days)
  if (!isOn || level === 0) return null
  return (
    <div title={days === null ? t.leads.noContact : t.leads.lastContact(days)} data-snow={level} className="relative z-[1] -mx-0.5 -mb-[0.45rem]">
      <svg viewBox="0 0 300 32" preserveAspectRatio="none" className="snowdrift block w-full" style={{ height: HEIGHTS[level] }} aria-hidden="true">
        <path d={DRIFTS[seed % DRIFTS.length]} transform="translate(0 2)" />
        <path d={DRIFTS[seed % DRIFTS.length]} transform="scale(1 0.96)" />
      </svg>
    </div>
  )
}
