export function StatusPill({ label, color }: { label: string; color?: string | null }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-muted-foreground ring-1 ring-foreground/20"
        style={color ? { backgroundColor: color } : undefined}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
