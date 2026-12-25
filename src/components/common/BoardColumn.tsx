import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'

export function Board({ label, children }: { label: string; children: React.ReactNode }) {
  const scroller = React.useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = React.useState({ left: false, right: false })

  const measure = React.useCallback(() => {
    const element = scroller.current
    if (!element) return
    const left = element.scrollLeft > 4
    const right = element.scrollWidth - element.clientWidth - element.scrollLeft > 4
    setHidden((current) => (current.left === left && current.right === right ? current : { left, right }))
  }, [])

  React.useEffect(() => {
    const element = scroller.current
    if (!element) return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [measure])
  // Columns can be added or removed without the board itself changing size.
  React.useEffect(measure, [measure, children])

  const scroll = (direction: 1 | -1) => {
    const element = scroller.current
    element?.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative h-full">
      <div
        ref={scroller}
        role="group"
        aria-label={label}
        onScroll={measure}
        className="flex h-full snap-x snap-mandatory gap-3 overflow-x-auto p-3 sm:px-5 md:snap-none"
      >
        {children}
      </div>
      {(hidden.left || hidden.right) && (
        <div className="absolute right-5 bottom-6 z-10 flex gap-1 rounded-full border bg-popover p-1 shadow-lg">
          <ScrollButton label={t.leads.scrollLeft} disabled={!hidden.left} onClick={() => scroll(-1)}>
            <ChevronLeft className="h-5 w-5" />
          </ScrollButton>
          <ScrollButton label={t.leads.scrollRight} disabled={!hidden.right} onClick={() => scroll(1)}>
            <ChevronRight className="h-5 w-5" />
          </ScrollButton>
        </div>
      )}
    </div>
  )
}

interface ScrollButtonProps {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}

function ScrollButton({ label, disabled, onClick, children }: ScrollButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground/40 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

interface BoardColumnProps {
  title: string
  subtitle: string
  color?: string | null
  /** Shown in place of cards when there are none. */
  empty?: string
  /** Receives the id of the card dropped here. Without it the column takes no cards. */
  onDropCard?: (id: number) => void
  /** Called when the end of the list comes into view. */
  onReachEnd?: () => void
  children: React.ReactNode
}

/** Columns share the full width; once they would get too narrow, the board scrolls instead. */
export function BoardColumn({ title, subtitle, color, empty, onDropCard, onReachEnd, children }: BoardColumnProps) {
  const [isOver, setIsOver] = React.useState(false)

  return (
    <section
      aria-label={title}
      className={cn(
        'flex w-[82vw] shrink-0 snap-center flex-col overflow-hidden rounded-xl border bg-muted-foreground/[0.07] transition-colors dark:bg-black/10 sm:w-auto sm:min-w-68 sm:flex-1',
        isOver && 'border-primary bg-primary/10'
      )}
      onDragOver={(event) => {
        if (!onDropCard) return
        event.preventDefault()
        if (!isOver) setIsOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setIsOver(false)
        const id = Number(event.dataTransfer.getData('text/plain'))
        if (id) onDropCard?.(id)
      }}
    >
      <div
        className="h-1 shrink-0 bg-muted-foreground/40 dark:border-b dark:border-white/15"
        style={color ? { backgroundColor: color } : undefined}
      />
      <header className="border-b bg-card px-3 py-2.5 text-center">
        <h2 className="truncate text-sm font-semibold" title={title}>
          {title}
        </h2>
        <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums" title={subtitle}>
          {subtitle}
        </p>
      </header>
      <div
        className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2 pb-16"
        onScroll={(event) => {
          const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
          if (scrollHeight - scrollTop - clientHeight < 200) onReachEnd?.()
        }}
      >
        {children}
        {empty && <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>}
      </div>
    </section>
  )
}
