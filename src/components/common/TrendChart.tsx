import * as React from 'react'
import { formatNumber } from '@/lib/utils'

export interface ChartPoint {
  /** Short text under the axis. */
  label: string
  /** Full text in the tooltip and the table. */
  title: string
  value: number
}

interface TrendChartProps {
  /** What is counted; names the chart, its tooltip and its table. */
  name: string
  /** Heading of the first table column. */
  axisName: string
  points: ChartPoint[]
  kind?: 'area' | 'bars'
  limit?: { label: string; value: number }
}

const HEIGHT = 240
const PADDING = { top: 16, right: 12, bottom: 28, left: 40 }
const LABEL_WIDTH = 64
const MAX_BAR = 24

/** Whole, round steps, about four of them. */
function getStep(max: number): number {
  const rough = max / 4
  const power = 10 ** Math.floor(Math.log10(Math.max(rough, 1)))
  return Math.max(1, [1, 2, 5, 10].map((factor) => factor * power).find((step) => step >= rough) ?? 10 * power)
}

export function TrendChart({ name, axisName, points, kind = 'area', limit }: TrendChartProps) {
  const container = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)

  React.useLayoutEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const max = Math.max(...points.map((point) => point.value), limit?.value ?? 0, 1)
  const step = getStep(max)
  const top = Math.ceil(max / step) * step
  const plotWidth = Math.max(0, width - PADDING.left - PADDING.right)
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom
  const baseline = PADDING.top + plotHeight
  const band = plotWidth / points.length
  const x = (index: number) =>
    PADDING.left +
    (kind === 'bars' || points.length === 1 ? band * (index + 0.5) : (plotWidth * index) / (points.length - 1))
  const y = (value: number) => baseline - (value / top) * plotHeight

  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.value)}`).join('')
  const labelEvery = Math.max(1, Math.ceil((points.length * LABEL_WIDTH) / Math.max(plotWidth, 1)))
  const barWidth = Math.min(MAX_BAR, Math.max(2, band - 2))
  const current = active === null ? undefined : points[active]

  const pointAt = (event: React.PointerEvent) => {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left - PADDING.left
    const index = kind === 'bars' ? Math.floor(position / band) : Math.round((position / plotWidth) * (points.length - 1))
    setActive(Math.min(points.length - 1, Math.max(0, index || 0)))
  }
  const onKeyDown = (event: React.KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!move) return
    event.preventDefault()
    setActive((index) => Math.min(points.length - 1, Math.max(0, (index ?? points.length - 1) + move)))
  }

  return (
    <figure className="relative">
      <div
        ref={container}
        role="img"
        aria-label={name}
        tabIndex={0}
        onPointerMove={pointAt}
        onPointerDown={pointAt}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.currentTarget.matches(':focus-visible') && setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} className="block text-xs" aria-hidden="true">
            {Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step).map((tick) => (
              <g key={tick}>
                <line x1={PADDING.left} x2={width - PADDING.right} y1={y(tick)} y2={y(tick)} className="stroke-border" />
                <text x={PADDING.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground tabular-nums">
                  {formatNumber(tick)}
                </text>
              </g>
            ))}
            {points.map(
              (point, index) =>
                index % labelEvery === 0 && (
                  <text
                    key={point.title}
                    x={x(index)}
                    y={HEIGHT - 8}
                    textAnchor={kind === 'area' && index === 0 && points.length > 1 ? 'start' : x(index) > width - 32 ? 'end' : 'middle'}
                    className="fill-muted-foreground"
                  >
                    {point.label}
                  </text>
                )
            )}

            {kind === 'area' ? (
              <>
                <path d={`${line}L${x(points.length - 1)},${baseline}L${x(0)},${baseline}Z`} className="fill-primary/10" />
                <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-primary" />
              </>
            ) : (
              points.map((point, index) => {
                const height = baseline - y(point.value)
                const radius = Math.min(4, height, barWidth / 2)
                const left = x(index) - barWidth / 2
                return (
                  <path
                    key={point.title}
                    d={`M${left},${baseline}v${radius - height}q0,${-radius} ${radius},${-radius}h${barWidth - 2 * radius}q${radius},0 ${radius},${radius}v${height - radius}Z`}
                    className="fill-primary"
                    opacity={active === null || active === index ? 1 : 0.55}
                  />
                )
              })
            )}

            {limit && (
              <g>
                <line
                  x1={PADDING.left}
                  x2={width - PADDING.right}
                  y1={y(limit.value)}
                  y2={y(limit.value)}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  className="stroke-muted-foreground"
                />
                <text x={width - PADDING.right} y={y(limit.value) - 6} textAnchor="end" className="fill-foreground">
                  {limit.label}: {formatNumber(limit.value)}
                </text>
              </g>
            )}

            {current && active !== null && kind === 'area' && (
              <g>
                <line x1={x(active)} x2={x(active)} y1={PADDING.top} y2={baseline} className="stroke-muted-foreground/50" />
                <circle cx={x(active)} cy={y(current.value)} r={5} strokeWidth={2} className="fill-primary stroke-popover" />
              </g>
            )}
          </svg>
        )}
      </div>

      {current && active !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-md border bg-popover px-3 py-1.5 text-sm whitespace-nowrap shadow-md"
          style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
        >
          <p className="font-semibold">{formatNumber(current.value)}</p>
          <p className="text-xs text-muted-foreground">{current.title}</p>
          {limit && (
            <p className="text-xs text-muted-foreground">
              {limit.label}: {formatNumber(limit.value)}
            </p>
          )}
        </div>
      )}

      <table className="sr-only">
        <caption>{name}</caption>
        <thead>
          <tr>
            <th>{axisName}</th>
            <th>{name}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.title}>
              <td>{point.title}</td>
              <td>{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
