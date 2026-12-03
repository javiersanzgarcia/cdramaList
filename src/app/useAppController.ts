import { useEffect, useMemo, useState } from 'react'
import { useInstallPrompt } from '@/app/hooks/useInstallPrompt'
import { useAppPersistence } from '@/app/hooks/useAppPersistence'
import { useBusyGuard } from '@/app/hooks/useBusyGuard'
import { useFavoritesBatch } from '@/app/hooks/useFavoritesBatch'
import { useReviewQueue } from '@/app/hooks/useReviewQueue'
import { filterSeries, watchedCount } from '@/features/series/model/series'
import { useSeriesActions } from '@/features/series/useSeriesActions'
import { useTagActions } from '@/features/tags/useTagActions'
import { useDriveSync } from '@/features/sync/hooks/useDriveSync'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { PlayerState, Tab } from '@/app/types'
import { useAppStore } from '@/store/appStore'
import { LEGACY_CLEANUP_KEYS } from '@/store/constants'

const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
const ENV_YOUTUBE_API_KEY = (import.meta.env.VITE_YOUTUBE_API_KEY ?? '').trim()
const ENV_SEMANTIC_API_URL = (import.meta.env.VITE_SEMANTIC_API_URL ?? '').trim()

export function useAppController() {
  const allSeries = useAppStore((state) => state.series)
  const setSeries = useAppStore((state) => state.setSeries)
  // Las series borradas se conservan marcadas con una lápida para que el
  // borrado se propague al sincronizar, pero no se muestran ni cuentan.
  const series = useMemo(() => allSeries.filter((item) => !item.deletedAt), [allSeries])
  const apiKeyOverride = useAppStore((state) => state.apiKeyOverride)
  const setApiKeyOverride = useAppStore((state) => state.setApiKeyOverride)
  const allTags = useAppStore((state) => state.tags)
  const setTags = useAppStore((state) => state.setTags)
  const tags = useMemo(() => allTags.filter((tag) => !tag.deletedAt), [allTags])
  const apiKey = ENV_YOUTUBE_API_KEY || apiKeyOverride
  const googleUser = useAppStore((state) => state.googleUser)
  const setGoogleUser = useAppStore((state) => state.setGoogleUser)
  // La sincronización trabaja con la lista completa para no perder las lápidas
  // de las series borradas.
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
  // La búsqueda de «Mi lista» es independiente de la de Inicio: cambiar de
  //pestaña no debe ocultar series sin que el usuario lo espere.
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
  // Distingue si el bloqueo de pantalla viene de actualizar una serie o del
  // lote de favoritas, para mostrar el mensaje adecuado.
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
    // Las acciones ven la lista completa (incluidas las lápidas) para no
    // reintroducir series borradas al construir la lista que se sincroniza.
    series: allSeries,
    setSeries,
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

  // Limpia claves antiguas: el token de GitHub y el Client ID editable, que
  // ahora se configura solo con VITE_GOOGLE_CLIENT_ID.
  useEffect(() => {
    try {
      for (const key of LEGACY_CLEANUP_KEYS) window.localStorage.removeItem(key)
    } catch {
      // Sin acceso a localStorage: no hay nada que limpiar.
    }
  }, [])

  const filtered = useMemo(() => filterSeries(series, query, filter), [series, query, filter])

  // Si se borra la etiqueta activa, el filtro vuelve a «Todas» sin guardar un
  // estado transitorio: se deriva en cada render.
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

  // Cerrar la ficha no descarta la cola de revisión: se conserva para poder
  // reabrirla con el botón flotante «Revisar novedades» sin recalcular todo.
  function closeSeries() {
    setSelectedSeriesId(null)
  }

  const {
    reset: handleReset,
    exportData: handleExport,
    importData: handleImport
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
    apiKeyLocked: ENV_YOUTUBE_API_KEY.length > 0,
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
    handleImport,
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

export type AppController = ReturnType<typeof useAppController>
