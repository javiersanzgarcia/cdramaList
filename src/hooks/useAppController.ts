import { useEffect, useMemo, useState } from 'react'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useAppPersistence } from '@/hooks/useAppPersistence'
import { useBusyGuard } from '@/hooks/useBusyGuard'
import { useFavoritesBatch } from '@/hooks/useFavoritesBatch'
import { useReviewQueue } from '@/hooks/useReviewQueue'
import { filterSeries, watchedCount } from '@/features/series/services/series'
import { useSeriesActions } from '@/features/series/hooks/useSeriesActions'
import { useTagActions } from '@/features/tags/hooks/useTagActions'
import { useDriveSync } from '@/features/sync/hooks/useDriveSync'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { PlayerState, Tab } from '@/types/app'
import { useAppStore } from '@/context/appStore'
import { LEGACY_CLEANUP_KEYS } from '@/context/constants'
import { setYouTubeProxyUrl } from '@/features/discovery/services/constants'

const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
const ENV_YOUTUBE_API_KEY = import.meta.env.DEV
  ? (import.meta.env.VITE_YOUTUBE_API_KEY ?? '').trim()
  : ''
const ENV_YOUTUBE_PROXY_URL = (import.meta.env.VITE_YOUTUBE_PROXY_URL ?? '').trim()
const ENV_SEMANTIC_API_URL = (import.meta.env.VITE_SEMANTIC_API_URL ?? '').trim()

setYouTubeProxyUrl(ENV_YOUTUBE_PROXY_URL)

export function useAppController() {
  const allSeries = useAppStore((state) => state.series)
  const setSeries = useAppStore((state) => state.setSeries)
  const series = useMemo(() => allSeries.filter((item) => !item.deletedAt), [allSeries])
  const apiKeyOverride = useAppStore((state) => state.apiKeyOverride)
  const setApiKeyOverride = useAppStore((state) => state.setApiKeyOverride)
  const allTags = useAppStore((state) => state.tags)
  const setTags = useAppStore((state) => state.setTags)
  const tags = useMemo(() => allTags.filter((tag) => !tag.deletedAt), [allTags])
  const apiKey = ENV_YOUTUBE_API_KEY || apiKeyOverride
  const googleUser = useAppStore((state) => state.googleUser)
  const setGoogleUser = useAppStore((state) => state.setGoogleUser)
  const drive = useDriveSync({
    clientId: ENV_CLIENT_ID,
    series: allSeries,
    setSeries,
    tags: allTags,
    setTags,
    onUser: setGoogleUser
  })
  const [accountOpen, setAccountOpen] = useState(false)

  const [query, setQuery] = useState('')
  const [listQuery, setListQuery] = useState('')
  const [listSort, setListSort] = useState<SeriesSort>('recent')
  const [filter, setFilter] = useState<Filter>('all')
  const [listFilter, setListFilter] = useState<Filter>('all')
  const [tagFilter, setTagFilter] = useState<string>('all')
  const [tagManagerOpen, setTagManagerOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('home')
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null)
  const [player, setPlayer] = useState<PlayerState | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addTargetId, setAddTargetId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [busyOperation, setBusyOperation] = useState<'series' | 'favorites'>('series')
  const { canInstall, promptInstall } = useInstallPrompt()
  const {
    updateSeries,
    openSeries,
    playSeries,
    savePosition,
    toggleFavorite,
    toggleSuperFavorite,
    setSeriesThumbnail,
    setSeriesStatus,
    updateAliases,
    updateOriginCountry,
    updateTitle,
    updatePartMeta,
    fillMissingDurations,
    setWatched,
    movePart,
    removePart,
    handleSave,
    deleteSeries,
    handleAddParts,
    handleRefreshSeries,
    handleRefreshFavorites,
    handleAddCandidate,
    discardCandidate
  } = useSeriesActions({
    series: allSeries,
    setSeries,
    tags,
    apiKey,
    semanticEndpoint: ENV_SEMANTIC_API_URL,
    drive,
    setSelectedSeriesId,
    setPlayer,
    setAddTargetId,
    setAddOpen
  })

  const { createTag, renameTag, deleteTag, toggleSeriesTag } = useTagActions({
    tags: allTags,
    setTags,
    setSeries
  })

  const {
    reviewQueue,
    reviewCandidates,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    openReviewSeries,
    openSeriesFromUi,
    reviewNext,
    handleNewsHandled,
    handleDeleteSeries,
    reviewRemaining
  } = useReviewQueue({
    selectedSeriesId,
    setSelectedSeriesId,
    openSeries,
    deleteSeries
  })

  const { refreshFavorites } = useFavoritesBatch({
    handleRefreshFavorites,
    setBusyOperation,
    setRefreshing,
    setReviewQueue,
    setReviewCandidates,
    openReviewSeries
  })

  useBusyGuard(refreshing)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

  useEffect(() => {
    try {
      for (const key of LEGACY_CLEANUP_KEYS) window.localStorage.removeItem(key)
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }, [])

  const filtered = useMemo(() => filterSeries(series, query, filter), [series, query, filter])

  const activeTagFilter =
    tagFilter !== 'all' && tags.some((tag) => tag.id === tagFilter) ? tagFilter : 'all'

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const item of series) {
      for (const id of item.tagIds ?? []) counts[id] = (counts[id] ?? 0) + 1
    }
    return counts
  }, [series])

  const selectedSeries = selectedSeriesId
    ? (series.find((item) => item.id === selectedSeriesId) ?? null)
    : null
  const playerSeries = player
    ? (series.find((item) => item.id === player.seriesId) ?? null)
    : null
  const addTarget = addTargetId
    ? (series.find((item) => item.id === addTargetId) ?? null)
    : null

  const watchedParts = useMemo(
    () => series.reduce((total, item) => total + watchedCount(item), 0),
    [series]
  )
  const favoriteCount = useMemo(() => series.filter((item) => item.favorite).length, [series])

  function openAdd() {
    setAddTargetId(null)
    setAddOpen(true)
  }

  function closeAdd() {
    setAddOpen(false)
    setAddTargetId(null)
  }

  function closeSeries() {
    setSelectedSeriesId(null)
  }

  const {
    reset: handleReset,
    exportData: handleExport,
    exportEncryptedData: handleExportEncrypted,
    importData: handleImport,
    importEncryptedData: handleImportEncrypted
  } = useAppPersistence({
    allSeries,
    allTags,
    updateSeries,
    setTags,
    setTagFilter,
    setListFilter,
    setListQuery,
    setListSort,
    setTagManagerOpen,
    setSelectedSeriesId,
    setPlayer,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    setAddOpen,
    setAddTargetId
  })

  function openSettingsFromAdd() {
    closeAdd()
    setSelectedSeriesId(null)
    setTab('settings')
  }

  const showFloatingActions =
    (reviewQueue.length > 0 || (tab === 'list' && series.length > 0)) &&
    !selectedSeries &&
    !player &&
    !addOpen

  return {
    tab,
    setTab,
    canInstall,
    promptInstall,
    googleUser,
    drive,
    accountOpen,
    setAccountOpen,
    filtered,
    series,
    tags,
    query,
    setQuery,
    filter,
    setFilter,
    apiKey,
    apiKeyLocked: ENV_YOUTUBE_API_KEY.length > 0 || ENV_YOUTUBE_PROXY_URL.length > 0,
    semanticConfigured: ENV_SEMANTIC_API_URL.length > 0,
    clientId: ENV_CLIENT_ID,
    openSeriesFromUi,
    playSeries,
    toggleFavorite,
    openAdd,
    refreshFavorites,
    listQuery,
    setListQuery,
    listSort,
    setListSort,
    activeTagFilter,
    listFilter,
    setListFilter,
    setTagFilter,
    setTagManagerOpen,
    watchedParts,
    favoriteCount,
    setApiKeyOverride,
    handleReset,
    handleExport,
    handleExportEncrypted,
    handleImport,
    handleImportEncrypted,
    showFloatingActions,
    reviewQueue,
    reviewCandidates,
    openReviewSeries,
    reviewNext,
    selectedSeries,
    player,
    playerSeries,
    refreshing,
    setBusyOperation,
    setRefreshing,
    closeSeries,
    toggleSuperFavorite,
    setSeriesThumbnail,
    setSeriesStatus,
    setWatched,
    movePart,
    removePart,
    handleAddParts,
    handleRefreshSeries,
    handleAddCandidate,
    discardCandidate,
    updateAliases,
    updateOriginCountry,
    updateTitle,
    toggleSeriesTag,
    createTag,
    fillMissingDurations,
    handleDeleteSeries,
    reviewRemaining,
    handleNewsHandled,
    addOpen,
    addTarget,
    closeAdd,
    handleSave,
    openSettingsFromAdd,
    setPlayer,
    savePosition,
    updatePartMeta,
    tagManagerOpen,
    allTags,
    tagCounts,
    renameTag,
    deleteTag,
    busyOperation
  }
}
