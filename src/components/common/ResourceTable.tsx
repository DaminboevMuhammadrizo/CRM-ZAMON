import { useEffect, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { t } from '@/i18n'
import type { useListState } from '@/hooks/useListState'
import type { Option } from '@/lib/options'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { PaginatedResponse } from '@/types'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

interface ResourceTableProps<T> {
  columns: Column<T>[]
  query: {
    data?: PaginatedResponse<T>
    error: unknown
    isPending: boolean
    isPlaceholderData: boolean
    refetch: () => unknown
  }
  list: ReturnType<typeof useListState>
  filter?: { label: string; allLabel: string; options: Option[] }
  /** Without it the menu column is left out. */
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
  canDelete?: (row: T) => boolean
}

export function ResourceTable<T extends { id: number }>({
  columns,
  query,
  list,
  filter,
  onEdit,
  onDelete,
  canDelete = () => true,
}: ResourceTableProps<T>) {
  const { data, error, isPending, isPlaceholderData, refetch } = query
  const rows = data?.data ?? []
  const meta = data?.meta
  const { setPage } = list

  // Deleting the last row of the last page would otherwise leave an empty page.
  const lastPage = meta && meta.page > meta.totalPages ? Math.max(1, meta.totalPages) : undefined
  useEffect(() => {
    if (lastPage !== undefined && !isPlaceholderData) setPage(lastPage)
  }, [lastPage, isPlaceholderData, setPage])

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t.search}
            placeholder={t.search}
            value={list.search}
            onChange={(event) => list.setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        {filter && (
          <Select value={list.filter} onValueChange={list.setFilter}>
            <SelectTrigger className="w-40 shrink-0" aria-label={filter.label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{filter.allLabel}</SelectItem>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        {error && !data ? (
          <TableMessage title={t.loadFailed} text={getErrorMessage(error)}>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t.retry}
            </Button>
          </TableMessage>
        ) : !isPending && rows.length === 0 ? (
          <TableMessage
            title={list.isFiltered ? t.nothingFound : t.empty}
            text={list.isFiltered ? t.tryAnother : t.emptyHint}
          />
        ) : (
          <Table className={cn(isPlaceholderData && 'opacity-60')} aria-busy={isPending || isPlaceholderData}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {columns.map((column) => (
                  <TableHead key={column.header} className={column.className}>
                    {column.header}
                  </TableHead>
                ))}
                {onEdit && (
                  <TableHead className="w-12">
                    <span className="sr-only">{t.actions}</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending
                ? Array.from({ length: 6 }, (_, index) => (
                    <TableRow key={index} className="hover:bg-transparent">
                      {columns.map((column) => (
                        <TableCell key={column.header} className={column.className}>
                          <div className="my-0.5 h-4 w-24 max-w-full rounded bg-muted" />
                        </TableCell>
                      ))}
                      {onEdit && <TableCell />}
                    </TableRow>
                  ))
                : rows.map((row) => (
                    <TableRow key={row.id}>
                      {columns.map((column) => (
                        <TableCell key={column.header} className={column.className}>
                          {column.cell(row)}
                        </TableCell>
                      ))}
                      {onEdit && (
                        <TableCell className="py-1.5 text-right">
                          <RowActions
                            onEdit={() => onEdit(row)}
                            onDelete={onDelete && canDelete(row) ? () => onDelete(row) : undefined}
                          />
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        )}
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span className="tabular-nums">
            {t.range((meta.page - 1) * meta.limit + 1, Math.min(meta.page * meta.limit, meta.total), meta.total)}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label={t.previousPage}
              disabled={meta.page <= 1 || isPlaceholderData}
              onClick={() => setPage(meta.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label={t.nextPage}
              disabled={meta.page >= meta.totalPages || isPlaceholderData}
              onClick={() => setPage(meta.page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function TableMessage({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-14 text-center">
      <p className="text-sm font-medium">{title}</p>
      {text && <p className="text-sm text-muted-foreground">{text}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function RowActions({
  onEdit,
  onDelete,
  children,
}: {
  onEdit: () => void
  onDelete?: () => void
  children?: ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label={t.actions}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil className="mr-2 h-4 w-4" /> {t.edit}
        </DropdownMenuItem>
        {children}
        {onDelete && (
          <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
            <Trash2 className="mr-2 h-4 w-4" /> {t.delete}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
