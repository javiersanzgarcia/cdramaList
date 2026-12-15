import { useState } from 'react'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { Tab } from '@/types/app'

export function useLibraryState() {
  const [tab, setTab] = useState<Tab>('home')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [listQuery, setListQuery] = useState('')
  const [listSort, setListSort] = useState<SeriesSort>('recent')
  const [listFilter, setListFilter] = useState<Filter>('all')
  const [tagFilter, setTagFilter] = useState<string>('all')

  return {
    tab,
    setTab,
    query,
    setQuery,
    filter,
    setFilter,
    listQuery,
    setListQuery,
    listSort,
    setListSort,
    listFilter,
    setListFilter,
    tagFilter,
    setTagFilter
  }
}
