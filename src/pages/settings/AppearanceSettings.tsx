import * as React from 'react'
import { Check, ImagePlus, Languages, Monitor, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { language, languages, setLanguage, t, type Language } from '@/i18n'
import { animateChange } from '@/lib/transition'
import { toBackgroundImage } from '@/lib/image'
import { cn } from '@/lib/utils'
import { ACCENTS, BACKGROUNDS, SIZES, useAppearanceStore } from '@/store/appearanceStore'
import { SettingsSection } from './SettingsSection'

const themes = [
  { value: 'light', label: t.appearance.light, icon: <Sun className="h-4 w-4" /> },
  { value: 'dark', label: t.appearance.dark, icon: <Moon className="h-4 w-4" /> },
  { value: 'system', label: t.appearance.system, icon: <Monitor className="h-4 w-4" /> },
]
const A_SIZES = { small: 'text-sm', normal: 'text-xl', large: 'text-3xl' }
const keys = <T extends object>(object: T) => Object.keys(object) as (keyof T)[]

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme()
  const { accent, size, background, image, transparency, blur, dim, snowfall, snowdrifts, update, setImage, reset } = useAppearanceStore()
  const [isReading, setIsReading] = React.useState(false)

  const upload = async (file?: File) => {
    if (!file) return
    setIsReading(true)
    try {
      if (!setImage(await toBackgroundImage(file))) toast.error(t.appearance.uploadFailed)
    } catch {
      toast.error(t.appearance.uploadFailed)
    } finally {
      setIsReading(false)
    }
  }

  return (
    <SettingsSection
      title={t.settings.appearance}
      description={t.appearance.text}
      action={
        <Button
          variant="outline"
          onClick={() => {
            animateChange(() => {
              reset()
              setTheme('system')
            })
          }}
        >
          <RotateCcw className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">{t.appearance.reset}</span>
        </Button>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-6 rounded-xl border bg-card p-5">
          <Choices
            name="language"
            legend={t.appearance.language}
            value={language}
            options={keys(languages).map((value) => ({ value, label: languages[value], icon: <Languages className="h-4 w-4" /> }))}
            onChange={(value) => setLanguage(value as Language)}
          />
          <Choices name="theme" legend={t.appearance.theme} value={theme} options={themes} onChange={(value) => animateChange(() => setTheme(value))} />
          <Choices
            name="size"
            legend={t.appearance.size}
            value={size}
            options={keys(SIZES).map((value) => ({
              value,
              label: t.appearance.sizes[value],
              icon: <span className={cn('block leading-none font-semibold', A_SIZES[value])}>A</span>,
            }))}
            onChange={(value) => animateChange(() => update({ size: value as keyof typeof SIZES }), 'fade')}
          />
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t.appearance.accent}</legend>
            <div className="flex flex-wrap gap-3">
              {keys(ACCENTS).map((value) => (
                <label
                  key={value}
                  title={t.appearance.accents[value]}
                  style={{ backgroundColor: ACCENTS[value] }}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-white ring-offset-2 ring-offset-popover has-checked:ring-2 has-checked:ring-foreground/40 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    name="accent"
                    aria-label={t.appearance.accents[value]}
                    checked={accent === value}
                    onChange={() => animateChange(() => update({ accent: value }))}
                    className="sr-only"
                  />
                  {accent === value && <Check className="h-5 w-5" aria-hidden="true" />}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="space-y-6 rounded-xl border bg-card p-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t.appearance.background}</legend>
            <div className="grid grid-cols-3 gap-3">
              {[...keys(BACKGROUNDS), ...(image ? (['image'] as const) : [])].map((value) => (
                <label
                  key={value}
                  className={cn(
                    'cursor-pointer overflow-hidden rounded-lg border-2 text-center text-xs has-focus-visible:ring-2 has-focus-visible:ring-ring',
                    background === value ? 'border-primary font-medium' : 'border-border hover:border-primary/50'
                  )}
                >
                  <input
                    type="radio"
                    name="background"
                    checked={background === value}
                    onChange={() => animateChange(() => update({ background: value }))}
                    className="sr-only"
                  />
                  <span
                    className="block h-16 bg-background bg-cover bg-center"
                    style={{ backgroundImage: value === 'image' ? `url("${image}")` : BACKGROUNDS[value] || undefined }}
                  />
                  <span className="block py-1.5">{t.appearance.backgrounds[value]}</span>
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <label className={cn('cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-ring', isReading && 'opacity-50')}>
                  <ImagePlus className="h-4 w-4" /> {isReading ? t.loading : image ? t.appearance.replace : t.appearance.upload}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isReading}
                    className="sr-only"
                    onChange={({ target }) => {
                      upload(target.files?.[0])
                      target.value = ''
                    }}
                  />
                </label>
              </Button>
              {image && (
                <Button variant="ghost" size="sm" onClick={() => setImage(null)}>
                  <Trash2 className="h-4 w-4" /> {t.appearance.remove}
                </Button>
              )}
            </div>
          </fieldset>

          <fieldset disabled={background === 'none'} className="space-y-4 disabled:opacity-50">
            <Slider label={t.appearance.transparency} value={transparency} max={60} unit="%" onChange={(value) => update({ transparency: value })} />
            <Slider label={t.appearance.blur} value={blur} max={30} unit="px" onChange={(value) => update({ blur: value })} />
            <Slider label={t.appearance.dim} value={dim} max={90} unit="%" onChange={(value) => update({ dim: value })} />
          </fieldset>
          {background === 'none' && <p className="text-xs text-muted-foreground">{t.appearance.glassHint}</p>}

          <div className="space-y-4 border-t pt-5">
            <Toggle
              label={t.appearance.snowfall}
              hint={t.appearance.snowfallHint}
              checked={snowfall}
              onChange={(value) => update({ snowfall: value })}
            />
            <Toggle
              label={t.appearance.snowdrifts}
              hint={t.appearance.snowdriftsHint}
              checked={snowdrifts}
              onChange={(value) => update({ snowdrifts: value })}
            />
          </div>
        </div>
      </div>
    </SettingsSection>
  )
}

interface ChoicesProps {
  name: string
  legend: string
  value?: string
  options: { value: string; label: string; icon: React.ReactNode }[]
  onChange: (value: string) => void
}

function Choices({ name, legend, value, options, onChange }: ChoicesProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring',
              value === option.value ? 'border-primary bg-primary/8 text-primary' : 'hover:bg-accent'
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span aria-hidden="true">{option.icon}</span>
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

interface ToggleProps {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
      <span>
        <span className="block font-medium">{label}</span>
        <span className="text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  )
}

interface SliderProps {
  label: string
  value: number
  max: number
  unit: string
  onChange: (value: number) => void
}

function Slider({ label, value, max, unit, onChange }: SliderProps) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-primary"
      />
    </label>
  )
}
