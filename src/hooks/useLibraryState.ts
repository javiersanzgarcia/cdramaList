import { useState } from 'react'

import type { Dispatch, SetStateAction } from 'react'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { Tab } from '@/types/app'

interface UseLibraryStateResult {
  tab: Tab
  setTab: Dispatch<SetStateAction<Tab>>
  query: string
  setQuery: Dispatch<SetStateAction<string>>
  filter: Filter
  setFilter: Dispatch<SetStateAction<Filter>>
  listQuery: string
  setListQuery: Dispatch<SetStateAction<string>>
  listSort: SeriesSort
  setListSort: Dispatch<SetStateAction<SeriesSort>>
  listFilter: Filter
  setListFilter: Dispatch<SetStateAction<Filter>>
  tagFilter: string
  setTagFilter: Dispatch<SetStateAction<string>>
}

export function useLibraryState(): UseLibraryStateResult {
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
