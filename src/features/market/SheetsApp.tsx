import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Code, Download, ExternalLink, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { CopyButton } from '@/components/common/CopyButton'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Field } from '@/components/common/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  getSheetUrl,
  useConnectSheet,
  useDisconnectSheet,
  useImportSheet,
  useSheets,
  useSheetScript,
  useToggleSheet,
} from '@/hooks/useMarket'
import { t } from '@/i18n'
import { getErrorMessage } from '@/services/api'
import type { SheetConfig } from '@/types'
import { AppDialog, QueryState } from './AppDialog'

const showError = (error: unknown) => toast.error(getErrorMessage(error))

const schema = z.object({
  sheetUrl: z.string().trim().regex(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+/, t.sheets.urlError),
  sheetName: z.string().trim().min(1, t.sheets.sheetError),
})

export function SheetsApp({ projectId, onClose }: { projectId: number; onClose: () => void }) {
  const sheets = useSheets(projectId)
  const connect = useConnectSheet()
  const disconnect = useDisconnectSheet()
  const [removing, setRemoving] = React.useState<{ item: SheetConfig; name: string } | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { sheetUrl: '', sheetName: '' } })

  const onSubmit = handleSubmit((values) =>
    connect.mutate(
      { projectId, ...values },
      {
        onSuccess: () => {
          toast.success(t.sheets.connected)
          reset()
        },
        onError: showError,
      }
    )
  )

  const [name, text] = t.market.apps.sheets
  return (
    <AppDialog title={name} description={text} onClose={onClose}>
      <QueryState query={sheets} />
      {!!sheets.data?.length && (
        <ul className="mb-5 space-y-3">
          {sheets.data.map((sheet) => (
            <Sheet key={sheet.id} sheet={sheet} onRemove={() => setRemoving({ item: sheet, name: sheet.sheetName })} />
          ))}
        </ul>
      )}
      {sheets.data && (
        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">{t.sheets.new}</h3>
          <Field id="sheetUrl" label={t.sheets.url} error={errors.sheetUrl?.message}>
            <Input
              id="sheetUrl"
              type="url"
              placeholder="https://docs.google.com/spreadsheets/d/…"
              aria-invalid={!!errors.sheetUrl}
              {...register('sheetUrl')}
            />
          </Field>
          <Field id="sheetName" label={t.sheets.sheet} error={errors.sheetName?.message}>
            <Input id="sheetName" placeholder="Sheet1" aria-invalid={!!errors.sheetName} {...register('sheetName')} />
          </Field>
          <Button type="submit" disabled={connect.isPending}>
            {connect.isPending ? t.saving : t.market.connect}
          </Button>
        </form>
      )}
      <DeleteDialog
        mutation={disconnect}
        title={t.sheets.removeTitle}
        target={removing}
        consequence={t.sheets.removeText}
        onClose={() => setRemoving(null)}
      />
    </AppDialog>
  )
}

function Sheet({ sheet, onRemove }: { sheet: SheetConfig; onRemove: () => void }) {
  const toggle = useToggleSheet()
  const load = useImportSheet()
  const script = useSheetScript()

  return (
    <li className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{sheet.sheetName}</p>
          <a
            href={getSheetUrl(sheet.sheetId)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            {t.sheets.openSheet} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <Switch
          checked={sheet.isActive}
          disabled={toggle.isPending}
          aria-label={t.sheets.toggle(sheet.sheetName)}
          onCheckedChange={(isActive) =>
            toggle.mutate(
              { ...sheet, isActive },
              { onSuccess: () => toast.success(isActive ? t.sheets.turnedOn : t.sheets.turnedOff), onError: showError }
            )
          }
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!sheet.isActive || load.isPending}
          onClick={() =>
            load.mutate(sheet, {
              onSuccess: ({ success, skipped, failed }) => toast.success(t.sheets.imported(success, skipped, failed)),
              onError: showError,
            })
          }
        >
          <Download className="h-4 w-4" /> {load.isPending ? t.loading : t.sheets.import}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={script.isPending}
          onClick={() => (script.data ? script.reset() : script.mutate(sheet, { onError: showError }))}
        >
          <Code className="h-4 w-4" /> {script.isPending ? t.loading : t.sheets.script}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto text-muted-foreground hover:text-destructive"
          aria-label={`${t.delete}: ${sheet.sheetName}`}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {script.data && (
        <div className="space-y-2 border-t pt-3 text-sm">
          <p className="break-words">{t.sheets.share(script.data.serviceAccountEmail)}</p>
          <p className="text-muted-foreground">{t.sheets.scriptHint}</p>
          <pre className="max-h-56 overflow-auto rounded-md bg-muted p-3 text-xs">{script.data.appsScriptCode}</pre>
          <CopyButton text={script.data.appsScriptCode} />
        </div>
      )}
    </li>
  )
}
