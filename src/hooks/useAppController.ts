import { useEffect, useMemo } from 'react'

import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useAppPersistence } from '@/hooks/useAppPersistence'
import { useBusyGuard } from '@/hooks/useBusyGuard'
import { useMobileBackNavigation } from '@/hooks/useMobileBackNavigation'
import { useFavoritesBatch } from '@/hooks/useFavoritesBatch'
import { useReviewQueue } from '@/hooks/useReviewQueue'
import { useSeriesActions } from '@/features/series/hooks/useSeriesActions'
import { useTagActions } from '@/features/tags/hooks/useTagActions'
import { useDriveSync } from '@/features/sync/hooks/useDriveSync'
import { useAppStore } from '@/store/appStore'
import { LEGACY_CLEANUP_KEYS } from '@/store/constants'
import { APP_CONFIGURATION } from '@/config/appConfiguration'
import { useAppOverlaysState } from '@/hooks/useAppOverlaysState'
import { useAppRefreshState } from '@/hooks/useAppRefreshState'
import { useLibraryState } from '@/hooks/useLibraryState'
import { useAppDerivedData } from '@/hooks/useAppDerivedData'

import type { Dispatch, SetStateAction } from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import type { FavoritesRefreshResult } from '@/features/library/types'
import type {
  Filter,
  Part,
  PartMetaPatch,
  Series,
  SeriesDraft,
  SeriesOriginCountry,
  SeriesSort,
  SeriesStatus
} from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { DriveSync, GoogleUser } from '@/features/sync/types'
import type { PlayerState, Tab } from '@/types/app'
import type { BusyOperation } from '@/hooks/useAppRefreshState'

interface UseAppControllerResult {
  navigation: {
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
  install: {
    canInstall: boolean
    promptInstall: () => Promise<void>
  }
  overlays: {
    accountOpen: boolean
    setAccountOpen: Dispatch<SetStateAction<boolean>>
    selectedSeries: Series | null
    player: PlayerState | null
    playerSeries: Series | null
    addOpen: boolean
    addTarget: Series | null
    closeAdd: () => void
    closeSeries: () => void
    openSettingsFromAdd: () => void
    setPlayer: Dispatch<SetStateAction<PlayerState | null>>
    tagManagerOpen: boolean
    setTagManagerOpen: Dispatch<SetStateAction<boolean>>
    refreshing: boolean
    setRefreshing: Dispatch<SetStateAction<boolean>>
    busyOperation: BusyOperation
    setBusyOperation: Dispatch<SetStateAction<BusyOperation>>
  }
  libraryData: {
    series: Series[]
    storedSeries: Series[]
    tags: Tag[]
    storedTags: Tag[]
    filtered: Series[]
    tagCounts: Record<string, number>
    watchedParts: number
    favoriteCount: number
    similarSeries: Series[]
  }
  account: {
    googleUser: GoogleUser | null
    drive: DriveSync
  }
  seriesActions: {
    openSeriesFromLibrary: (item: Series) => void
    playSeries: (item: Series, index: number) => void
    toggleFavorite: (id: string) => void
    refreshFavorites: () => Promise<FavoritesRefreshResult>
    toggleSuperFavorite: (id: string) => void
    setSeriesThumbnail: (id: string, thumbnail: string) => void
    setSeriesStatus: (id: string, status: SeriesStatus) => void
    setWatched: (seriesId: string, videoId: string, watched: boolean) => void
    movePart: (seriesId: string, fromIndex: number, toIndex: number) => void
    reorderPartsBulk: (seriesId: string, orderedIds: string[]) => void
    removePart: (seriesId: string, videoId: string) => void
    removeUnavailableParts: (seriesId: string) => void
    checkPartsAvailability: (
      item: Series
    ) => Promise<{ checked: number; removed: number; deleted: boolean }>
    handleAddParts: (item: Series) => void
    handleRefreshSeries: (
      item: Series,
      options?: { deep?: boolean }
    ) => Promise<SeriesRefreshResult>
    handleAddCandidate: (
      item: Series,
      candidate: ChapterCandidate,
      options: { partNumber?: number; isFinal?: boolean }
    ) => Promise<{ synced: boolean }>
    discardCandidate: (item: Series, videoId: string) => void
    updateAliases: (id: string, aliases: string[]) => void
    updateOriginCountry: (id: string, originCountry: SeriesOriginCountry) => void
    updateTitle: (id: string, title: string) => void
    updateSeriesNote: (id: string, note: string) => void
    updateSeriesRating: (id: string, rating: number | undefined) => void
    fillMissingDurations: (item: Series) => Promise<void>
    savePosition: (seriesId: string, videoId: string, seconds: number) => void
    updatePartMeta: (seriesId: string, videoId: string, patch: PartMetaPatch) => void
    handleSave: (draft: SeriesDraft, title: string, parts: Part[]) => void
  }
  tagActions: {
    toggleSeriesTag: (seriesId: string, tagId: string) => void
    createTag: (value: string) => string | null
    renameTag: (id: string, value: string) => boolean
    deleteTag: (id: string) => void
  }
  navigationActions: {
    openAdd: () => void
  }
  reviewActions: {
    deleteSeriesFromReview: (id: string) => void
  }
  review: {
    queue: string[]
    candidates: Record<string, ChapterCandidate[]>
    openReviewSeries: (id: string, candidates?: ChapterCandidate[]) => void
    reviewNext: () => void
    remaining: number
    handleNewsHandled: (id: string) => void
  }
  persistence: {
    handleReset: () => Promise<void>
    handleExport: () => Promise<void>
    handleExportEncrypted: (passphrase: string) => Promise<void>
    handleImport: (file: File) => Promise<void>
    handleImportEncrypted: (file: File, passphrase: string) => Promise<void>
    importLinks: (text: string) => Promise<number>
    handleUndoLastChange: () => Promise<boolean>
  }
  showFloatingActions: boolean
}

export function useAppController(): UseAppControllerResult {
  const library = useLibraryState()
  const overlays = useAppOverlaysState()
  const refresh = useAppRefreshState()
  const { googleClientId } = APP_CONFIGURATION
  const storedSeries = useAppStore((state) => state.series)
  const setSeries = useAppStore((state) => state.setSeries)
  const series = useMemo(() => storedSeries.filter((item) => !item.deletedAt), [storedSeries])
  const storedTags = useAppStore((state) => state.tags)
  const setTags = useAppStore((state) => state.setTags)
  const collections = useAppStore((state) => state.collections)
  const setCollections = useAppStore((state) => state.setCollections)
  const history = useAppStore((state) => state.history)
  const setHistory = useAppStore((state) => state.setHistory)
  const tags = useMemo(() => storedTags.filter((tag) => !tag.deletedAt), [storedTags])
  const googleUser = useAppStore((state) => state.googleUser)
  const setGoogleUser = useAppStore((state) => state.setGoogleUser)
  const drive = useDriveSync({
    clientId: googleClientId,
    series: storedSeries,
    setSeries,
    tags: storedTags,
    setTags,
    collections,
    setCollections,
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
    updateSeriesNote,
    updateSeriesRating,
    updatePartMeta,
    fillMissingDurations,
    setWatched,
    movePart,
    reorderPartsBulk,
    removePart,
    removeUnavailableParts,
    checkPartsAvailability,
    handleSave,
    deleteSeries,
    handleAddParts,
    handleRefreshSeries,
    handleRefreshFavorites,
    handleAddCandidate,
    discardCandidate
  } = useSeriesActions({
    series: storedSeries,
    setSeries,
    tags,
    drive,
    setSelectedSeriesId: overlays.setSelectedSeriesId,
    setPlayer: overlays.setPlayer,
    setAddTargetId: overlays.setAddTargetId,
    setAddOpen: overlays.setAddOpen
  })

  const { createTag, renameTag, deleteTag, toggleSeriesTag } = useTagActions({
    tags: storedTags,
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
    openSeriesFromLibrary,
    reviewNext,
    handleNewsHandled,
    deleteSeriesFromReview,
    reviewRemaining
  } = useReviewQueue({
    selectedSeriesId: overlays.selectedSeriesId,
    setSelectedSeriesId: overlays.setSelectedSeriesId,
    openSeries,
    deleteSeries
  })

  const { refreshFavorites } = useFavoritesBatch({
    handleRefreshFavorites,
    setBusyOperation: refresh.setBusyOperation,
    setRefreshing: refresh.setRefreshing,
    setReviewQueue,
    setReviewCandidates,
    openReviewSeries
  })

  useBusyGuard(refresh.refreshing)
  useMobileBackNavigation({
    selectedSeriesId: overlays.selectedSeriesId,
    playerOpen: Boolean(overlays.player),
    addOpen: overlays.addOpen,
    accountOpen: overlays.accountOpen,
    tagManagerOpen: overlays.tagManagerOpen,
    refreshing: refresh.refreshing,
    closePlayer: () => overlays.setPlayer(null),
    closeAdd,
    closeSeries,
    closeAccount: () => overlays.setAccountOpen(false),
    closeTagManager: () => overlays.setTagManagerOpen(false)
  })

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [library.tab])

  useEffect(() => {
    try {
      for (const key of LEGACY_CLEANUP_KEYS) window.localStorage.removeItem(key)
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }, [])

  const player = overlays.player
  const {
    filtered,
    activeTagFilter,
    tagCounts,
    selectedSeries,
    playerSeries,
    addTarget,
    watchedParts,
    favoriteCount,
    similarSeries,
    showFloatingActions
  } = useAppDerivedData({
    series,
    tags,
    tab: library.tab,
    query: library.query,
    filter: library.filter,
    tagFilter: library.tagFilter,
    selectedSeriesId: overlays.selectedSeriesId,
    player,
    addTargetId: overlays.addTargetId,
    addOpen: overlays.addOpen,
    reviewQueue
  })

  function openAdd() {
    overlays.setAddTargetId(null)
    overlays.setAddOpen(true)
  }

  function closeAdd() {
    overlays.setAddOpen(false)
    overlays.setAddTargetId(null)
  }

  function closeSeries() {
    overlays.setSelectedSeriesId(null)
  }

  const {
    reset: handleReset,
    exportData: handleExport,
    exportEncryptedData: handleExportEncrypted,
    importData: handleImport,
    importEncryptedData: handleImportEncrypted,
    importLinks,
    undoLastChange: handleUndoLastChange
  } = useAppPersistence({
    allSeries: storedSeries,
    allTags: storedTags,
    collections,
    history,
    updateSeries,
    setTags,
    setCollections,
    setHistory,
    setTagFilter: library.setTagFilter,
    setListFilter: library.setListFilter,
    setListQuery: library.setListQuery,
    setListSort: library.setListSort,
    setTagManagerOpen: overlays.setTagManagerOpen,
    setSelectedSeriesId: overlays.setSelectedSeriesId,
    setPlayer: overlays.setPlayer,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    setAddOpen: overlays.setAddOpen,
    setAddTargetId: overlays.setAddTargetId
  })

  function openSettingsFromAdd() {
    closeAdd()
    overlays.setSelectedSeriesId(null)
    library.setTab('settings')
  }

  return {
    navigation: {
      tab: library.tab,
      setTab: library.setTab,
      query: library.query,
      setQuery: library.setQuery,
      filter: library.filter,
      setFilter: library.setFilter,
      listQuery: library.listQuery,
      setListQuery: library.setListQuery,
      listSort: library.listSort,
      setListSort: library.setListSort,
      listFilter: library.listFilter,
      setListFilter: library.setListFilter,
      tagFilter: activeTagFilter,
      setTagFilter: library.setTagFilter
    },
    install: { canInstall, promptInstall },
    overlays: {
      accountOpen: overlays.accountOpen,
      setAccountOpen: overlays.setAccountOpen,
      selectedSeries,
      player,
      playerSeries,
      addOpen: overlays.addOpen,
      addTarget,
      closeAdd,
      closeSeries,
      openSettingsFromAdd,
      setPlayer: overlays.setPlayer,
      tagManagerOpen: overlays.tagManagerOpen,
      setTagManagerOpen: overlays.setTagManagerOpen,
      refreshing: refresh.refreshing,
      setRefreshing: refresh.setRefreshing,
      busyOperation: refresh.busyOperation,
      setBusyOperation: refresh.setBusyOperation
    },
    libraryData: {
      series,
      storedSeries,
      tags,
      storedTags,
      filtered,
      tagCounts,
      watchedParts,
      favoriteCount,
      similarSeries
    },
    account: { googleUser, drive },
    seriesActions: {
      openSeriesFromLibrary,
      playSeries,
      toggleFavorite,
      refreshFavorites,
      toggleSuperFavorite,
      setSeriesThumbnail,
      setSeriesStatus,
      setWatched,
      movePart,
      reorderPartsBulk,
      removePart,
      removeUnavailableParts,
      checkPartsAvailability,
      handleAddParts,
      handleRefreshSeries,
      handleAddCandidate,
      discardCandidate,
      updateAliases,
      updateOriginCountry,
      updateTitle,
      updateSeriesNote,
      updateSeriesRating,
      fillMissingDurations,
      savePosition,
      updatePartMeta,
      handleSave
    },
    tagActions: {
      toggleSeriesTag,
      createTag,
      renameTag,
      deleteTag
    },
    navigationActions: {
      openAdd
    },
    reviewActions: {
      deleteSeriesFromReview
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
      handleImportEncrypted,
      importLinks,
      handleUndoLastChange
    },
    showFloatingActions
  }
}
