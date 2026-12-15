import { useState } from 'react'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { PlayerState, Tab } from '@/types/app'

export function useAppUiState() {
  const [tab, setTab] = useState<Tab>('home')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [listQuery, setListQuery] = useState('')
  const [listSort, setListSort] = useState<SeriesSort>('recent')
  const [listFilter, setListFilter] = useState<Filter>('all')
  const [tagFilter, setTagFilter] = useState<string>('all')
  const [tagManagerOpen, setTagManagerOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null)
  const [player, setPlayer] = useState<PlayerState | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addTargetId, setAddTargetId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [busyOperation, setBusyOperation] = useState<'series' | 'favorites'>('series')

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
    setTagFilter,
    tagManagerOpen,
    setTagManagerOpen,
    accountOpen,
    setAccountOpen,
    selectedSeriesId,
    setSelectedSeriesId,
    player,
    setPlayer,
    addOpen,
    setAddOpen,
    addTargetId,
    setAddTargetId,
    refreshing,
    setRefreshing,
    busyOperation,
    setBusyOperation
  }
}
