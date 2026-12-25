import * as React from 'react'

const PAGE_SIZE = 10
const SEARCH_DELAY_MS = 300

/** Search, filter and page of a list. Typing only hits the server after a short pause. */
export function useListState() {
  const [search, setSearch] = React.useState('')
  const [appliedSearch, setAppliedSearch] = React.useState('')
  const [filter, setFilterValue] = React.useState('all')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const next = search.trim()
    if (next === appliedSearch) return
    const timer = setTimeout(() => {
      setAppliedSearch(next)
      setPage(1)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [search, appliedSearch])

  const setFilter = (value: string) => {
    setFilterValue(value)
    setPage(1)
  }

  return {
    search,
    setSearch,
    filter,
    setFilter,
    setPage,
    isFiltered: appliedSearch !== '' || filter !== 'all',
    params: {
      page,
      limit: PAGE_SIZE,
      filter: filter === 'all' ? undefined : filter,
      search: appliedSearch || undefined,
    },
  }
}
