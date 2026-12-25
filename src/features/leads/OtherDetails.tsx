import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { t } from '@/i18n'
import type { Detail } from '@/lib/otherDetails'

interface OtherDetailsProps {
  details: Detail[]
  error?: string
  onChange: (details: Detail[]) => void
}

export function OtherDetails({ details, error, onChange }: OtherDetailsProps) {
  const edit = (id: number, change: Partial<Detail>) =>
    onChange(details.map((detail) => (detail.id === id ? { ...detail, ...change } : detail)))
  const add = () => onChange([...details, { id: Math.max(-1, ...details.map(({ id }) => id)) + 1, name: '', value: '' }])

  return (
    <div className="space-y-2">
      {details.length === 0 && <p className="text-sm text-muted-foreground">{t.lead.otherHint}</p>}
      <ul className="space-y-2">
        {details.map(({ id, name, value }) => (
          <li key={id} className="grid grid-cols-[4rem_1fr_2.25rem] items-center gap-2 rounded-lg border bg-muted/50 p-2.5">
            <span className="text-xs text-muted-foreground" aria-hidden="true">
              {t.lead.otherName}
            </span>
            <Input
              aria-label={t.lead.otherName}
              placeholder={t.lead.otherNameExample}
              title={name}
              autoFocus={!name && !value}
              value={name}
              onChange={(event) => edit(id, { name: event.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive"
              aria-label={t.lead.otherRemove(name || t.lead.otherName)}
              onClick={() => onChange(details.filter((detail) => detail.id !== id))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <span className="text-xs text-muted-foreground" aria-hidden="true">
              {t.lead.otherValue}
            </span>
            {/* Answers from forms can be long, so the box grows with the text. */}
            <Textarea
              rows={1}
              aria-label={name || t.lead.otherValue}
              placeholder={t.lead.empty}
              value={value}
              onChange={(event) => edit(id, { value: event.target.value })}
              className="col-span-2 field-sizing-content min-h-9 resize-none font-medium"
            />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <Button type="button" variant="ghost" className="w-full border border-dashed border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary" onClick={add}>
        <Plus className="h-4 w-4" /> {t.lead.otherAdd}
      </Button>
    </div>
  )
}
