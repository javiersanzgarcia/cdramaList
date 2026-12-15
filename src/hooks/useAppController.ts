import { useEffect, useMemo } from 'react'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useAppPersistence } from '@/hooks/useAppPersistence'
import { useBusyGuard } from '@/hooks/useBusyGuard'
import { useFavoritesBatch } from '@/hooks/useFavoritesBatch'
import { useReviewQueue } from '@/hooks/useReviewQueue'
import { filterSeries, watchedCount } from '@/features/series/services/series'
import { useSeriesActions } from '@/features/series/hooks/useSeriesActions'
import { useTagActions } from '@/features/tags/hooks/useTagActions'
import { useDriveSync } from '@/features/sync/hooks/useDriveSync'
import { useAppStore } from '@/context/appStore'
import { LEGACY_CLEANUP_KEYS } from '@/context/constants'
import { setYouTubeProxyUrl } from '@/features/discovery/services/constants'
import { useAppConfiguration } from '@/hooks/useAppConfiguration'
import { useAppUiState } from '@/hooks/useAppUiState'

const ENV_YOUTUBE_PROXY_URL = (import.meta.env.VITE_YOUTUBE_PROXY_URL ?? '').trim()

setYouTubeProxyUrl(ENV_YOUTUBE_PROXY_URL)

export function useAppController() {
  const ui = useAppUiState()
  const { clientId } = useAppConfiguration()
  const allSeries = useAppStore((state) => state.series)
  const setSeries = useAppStore((state) => state.setSeries)
  const series = useMemo(() => allSeries.filter((item) => !item.deletedAt), [allSeries])
  const allTags = useAppStore((state) => state.tags)
  const setTags = useAppStore((state) => state.setTags)
  const tags = useMemo(() => allTags.filter((tag) => !tag.deletedAt), [allTags])
  const googleUser = useAppStore((state) => state.googleUser)
  const setGoogleUser = useAppStore((state) => state.setGoogleUser)
  const drive = useDriveSync({
    clientId,
    series: allSeries,
    setSeries,
    tags: allTags,
    setTags,
    onUser: setGoogleUser
  })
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
    drive,
    setSelectedSeriesId: ui.setSelectedSeriesId,
    setPlayer: ui.setPlayer,
    setAddTargetId: ui.setAddTargetId,
    setAddOpen: ui.setAddOpen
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
    selectedSeriesId: ui.selectedSeriesId,
    setSelectedSeriesId: ui.setSelectedSeriesId,
    openSeries,
    deleteSeries
  })

  const { refreshFavorites } = useFavoritesBatch({
    handleRefreshFavorites,
    setBusyOperation: ui.setBusyOperation,
    setRefreshing: ui.setRefreshing,
    setReviewQueue,
    setReviewCandidates,
    openReviewSeries
  })

  useBusyGuard(ui.refreshing)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [ui.tab])

  useEffect(() => {
    try {
      for (const key of LEGACY_CLEANUP_KEYS) window.localStorage.removeItem(key)
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }, [])

  const filtered = useMemo(
    () => filterSeries(series, ui.query, ui.filter),
    [series, ui.query, ui.filter]
  )

  const activeTagFilter =
    ui.tagFilter !== 'all' && tags.some((tag) => tag.id === ui.tagFilter)
      ? ui.tagFilter
      : 'all'

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const item of series) {
      for (const id of item.tagIds ?? []) counts[id] = (counts[id] ?? 0) + 1
    }
    return counts
  }, [series])

  const selectedSeries = ui.selectedSeriesId
    ? (series.find((item) => item.id === ui.selectedSeriesId) ?? null)
    : null
  const player = ui.player
  const playerSeries = player
    ? (series.find((item) => item.id === player.seriesId) ?? null)
    : null
  const addTarget = ui.addTargetId
    ? (series.find((item) => item.id === ui.addTargetId) ?? null)
    : null

  const watchedParts = useMemo(
    () => series.reduce((total, item) => total + watchedCount(item), 0),
    [series]
  )
  const favoriteCount = useMemo(() => series.filter((item) => item.favorite).length, [series])

  function openAdd() {
    ui.setAddTargetId(null)
    ui.setAddOpen(true)
  }

  function closeAdd() {
    ui.setAddOpen(false)
    ui.setAddTargetId(null)
  }

  function closeSeries() {
    ui.setSelectedSeriesId(null)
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
    setTagFilter: ui.setTagFilter,
    setListFilter: ui.setListFilter,
    setListQuery: ui.setListQuery,
    setListSort: ui.setListSort,
    setTagManagerOpen: ui.setTagManagerOpen,
    setSelectedSeriesId: ui.setSelectedSeriesId,
    setPlayer: ui.setPlayer,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    setAddOpen: ui.setAddOpen,
    setAddTargetId: ui.setAddTargetId
  })

  function openSettingsFromAdd() {
    closeAdd()
    ui.setSelectedSeriesId(null)
    ui.setTab('settings')
  }

  const showFloatingActions =
    (reviewQueue.length > 0 || (ui.tab === 'list' && series.length > 0)) &&
    !selectedSeries &&
    !ui.player &&
    !ui.addOpen

  return {
    navigation: {
      tab: ui.tab,
      setTab: ui.setTab,
      query: ui.query,
      setQuery: ui.setQuery,
      filter: ui.filter,
      setFilter: ui.setFilter,
      listQuery: ui.listQuery,
      setListQuery: ui.setListQuery,
      listSort: ui.listSort,
      setListSort: ui.setListSort,
      listFilter: ui.listFilter,
      setListFilter: ui.setListFilter,
      tagFilter: activeTagFilter,
      setTagFilter: ui.setTagFilter
    },
    install: { canInstall, promptInstall },
    overlays: {
      accountOpen: ui.accountOpen,
      setAccountOpen: ui.setAccountOpen,
      selectedSeries,
      player,
      playerSeries,
      addOpen: ui.addOpen,
      addTarget,
      closeAdd,
      closeSeries,
      openSettingsFromAdd,
      setPlayer: ui.setPlayer,
      tagManagerOpen: ui.tagManagerOpen,
      setTagManagerOpen: ui.setTagManagerOpen,
      refreshing: ui.refreshing,
      setRefreshing: ui.setRefreshing,
      busyOperation: ui.busyOperation,
      setBusyOperation: ui.setBusyOperation
    },
    data: {
      series,
      allSeries,
      tags,
      allTags,
      filtered,
      tagCounts,
      watchedParts,
      favoriteCount
    },
    account: { googleUser, drive },
    actions: {
      openSeriesFromUi,
      playSeries,
      toggleFavorite,
      openAdd,
      refreshFavorites,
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
      savePosition,
      updatePartMeta,
      renameTag,
      deleteTag,
      handleSave
    },
    review: {
      queue: reviewQueue,
      candidates: reviewCandidates,
      openReviewSeries,
      reviewNext,
      remaining: reviewRemaining,
      handleNewsHandled
    },
    persistence: {
      handleReset,
      handleExport,
      handleExportEncrypted,
      handleImport,
      handleImportEncrypted
    },
    showFloatingActions
  }
}
