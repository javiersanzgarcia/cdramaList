import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DriveError,
  pullFromDrive,
  pushToDrive,
  syncSignature
} from '@/features/sync/services/drive'
import {
  cleanupUnavailableVideos,
  mergeSeriesCollections,
  seriesStatus
} from '@/features/series/services/series'
import {
  autoTagIdsForTitle,
  mergeTagCollections,
  pruneSeriesTags
} from '@/features/tags/services/tags'
import {
  AUTO_SYNC_DEBOUNCE_MS,
  DRIVE_CLEANUP_INTERVAL_MS
} from '@/features/sync/services/constants'
import type {
  DriveConflictChoice,
  DriveConflictSummary,
  DrivePersistenceState,
  DriveSync,
  DriveSyncStatus,
  SyncMessage,
  UseDriveSyncOptions
} from '@/features/sync/types'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import { useAppStore } from '@/store/appStore'
import { useDriveAuth } from '@/features/sync/hooks/useDriveAuth'
import {
  getSyncBase,
  saveLocalSnapshot,
  saveSyncBase
} from '@/features/sync/services/localSnapshot'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import type { SeriesCollection } from '@/features/library/types'
import { mergeCollections } from '@/features/library/services/collections'
import {
  getYouTubeUsage,
  mergeYouTubeUsage,
  setYouTubeUsage
} from '@/features/discovery/services/youtubeUsage'
import type { YouTubeUsage } from '@/features/discovery/types'
import { hasDriveConflict } from '@/features/sync/services/driveConflict'
import { recordDiagnostic } from '@/features/diagnostics/services/diagnostics'
import { t } from '@/i18n'

type DriveState = DrivePersistenceState

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : t('sync.error.unexpected')
}

function adoptYouTubeUsage(remote?: YouTubeUsage): YouTubeUsage {
  const merged = mergeYouTubeUsage(getYouTubeUsage(), remote)
  return setYouTubeUsage(merged)
}

export function useDriveSync({
  clientId,
  series,
  setSeries,
  tags,
  setTags,
  collections,
  setCollections,
  onUser
}: UseDriveSyncOptions): DriveSync {
  const { apiKey } = useYouTubeConfiguration()
  const state = useAppStore((store) => store.drive)
  const setState = useAppStore((store) => store.setDrive)
  const [connected, setConnected] = useState(false)
  const [status, setStatus] = useState<DriveSyncStatus>('disconnected')
  const [message, setMessage] = useState<SyncMessage | null>(null)
  const [busy, setBusy] = useState(false)
  const [lastSyncedSignature, setLastSyncedSignature] = useState<string | null>(null)
  const [conflict, setConflict] = useState<DriveConflictSummary | null>(null)
  const pendingConflictRef = useRef<{
    token: string
    fileId: string | null
    mergedSeries: Series[]
    mergedTags: Tag[]
    localSeries: Series[]
    localTags: Tag[]
    remoteSeries: Series[]
    remoteTags: Tag[]
    localCollections: SeriesCollection[]
    remoteCollections: SeriesCollection[]
    mergedCollections: SeriesCollection[]
  } | null>(null)
  const lastAutoSyncAttemptRef = useRef<string | null>(null)

  const seriesRef = useRef(series)
  const tagsRef = useRef(tags)
  const collectionsRef = useRef(collections)
  const lastSyncedSeriesRef = useRef<Series[] | null>(null)
  const lastSyncedTagsRef = useRef<Tag[] | null>(null)
  const lastSyncedCollectionsRef = useRef<SeriesCollection[] | null>(null)
  const fileIdRef = useRef<string | null>(state.fileId ?? null)
  const runningRef = useRef(false)
  const restoredRef = useRef(false)
  const syncBaseLoadedRef = useRef(false)

  useEffect(() => {
    if (syncBaseLoadedRef.current) return
    syncBaseLoadedRef.current = true
    void (async () => {
      const base = await getSyncBase()
      if (!base) return
      if (!lastSyncedSeriesRef.current) lastSyncedSeriesRef.current = base.series
      if (!lastSyncedTagsRef.current) lastSyncedTagsRef.current = base.tags
      if (!lastSyncedCollectionsRef.current) lastSyncedCollectionsRef.current = base.collections
    })()
  }, [])

  useEffect(() => {
    seriesRef.current = series
  }, [series])

  useEffect(() => {
    tagsRef.current = tags
  }, [tags])

  useEffect(() => {
    collectionsRef.current = collections
  }, [collections])

  const signature = useMemo(
    () => syncSignature(series, tags, collections),
    [series, tags, collections]
  )
  const dirty = connected && lastSyncedSignature !== null && signature !== lastSyncedSignature

  const saveState = useCallback(
    (patch: Partial<DriveState>) => {
      setState((current) => ({ ...current, ...patch }))
    },
    [setState]
  )
  const { connectedRef, getToken, authenticate, clearAuthentication, revokeCurrentToken } =
    useDriveAuth({ clientId, onUser, saveState })

  const handleDriveError = useCallback(
    (cause: unknown) => {
      if (cause instanceof DriveError && cause.code === 'auth') {
        clearAuthentication()
        pendingConflictRef.current = null
        setConflict(null)
        setConnected(false)
        saveState({ enabled: false, email: undefined })
      }

      setStatus('error')
      setMessage({ kind: 'error', text: errorMessage(cause) })
      recordDiagnostic({
        source: 'sync',
        message: errorMessage(cause),
        code: cause instanceof DriveError ? cause.code : 'unknown',
        syncConnected: connectedRef.current,
        syncStatus: 'error'
      })
    },
    [clearAuthentication, connectedRef, saveState]
  )

  const syncWithToken = useCallback(
    async (
      token: string,
      silent = false,
      seriesOverride?: Series[],
      tagsOverride?: Tag[]
    ): Promise<boolean> => {
      if (runningRef.current) return false

      runningRef.current = true
      setBusy(true)
      setStatus('syncing')
      if (!silent) setMessage(null)

      try {
        const remote = await pullFromDrive(token)
        adoptYouTubeUsage(remote?.youtubeUsage)
        const local = seriesOverride ?? seriesRef.current
        const localTags = tagsOverride ?? tagsRef.current
        const localCollections = collectionsRef.current
        const mergedTags = remote
          ? mergeTagCollections(localTags, remote.tags, lastSyncedTagsRef.current ?? undefined)
          : localTags
        let merged = pruneSeriesTags(
          remote
            ? mergeSeriesCollections(
                local,
                remote.series,
                lastSyncedSeriesRef.current ?? undefined
              )
            : local,
          mergedTags
        )
        const mergedCollections = remote
          ? mergeCollections(
              localCollections,
              remote.collections ?? [],
              lastSyncedCollectionsRef.current ?? []
            )
          : localCollections

        const baseSeries = lastSyncedSeriesRef.current
        const baseTags = lastSyncedTagsRef.current
        let autoMergedConflict = false
        if (remote && baseSeries) {
          if (
            hasDriveConflict(
              local,
              localTags,
              remote.series,
              remote.tags,
              localCollections,
              remote.collections ?? [],
              baseSeries,
              baseTags ?? [],
              lastSyncedCollectionsRef.current ?? []
            )
          ) {
            autoMergedConflict = true
          }
        }

        pendingConflictRef.current = null
        setConflict(null)

        let autoTaggedCount = 0
        merged = merged.map((item) => {
          if (item.deletedAt) return item
          if ((item.tagIds ?? []).length > 0) return item
          if (seriesStatus(item) !== 'planned') return item
          const tagIds = autoTagIdsForTitle(item.title, mergedTags)
          if (tagIds.length === 0) return item
          autoTaggedCount += 1
          return { ...item, tagIds, updatedAt: Date.now() }
        })

        let removedUnavailable = 0
        let markedUnavailableParts = 0
        const lastCleanupAt = useAppStore.getState().drive.lastCleanupAt
        const shouldCleanup =
          !lastCleanupAt || Date.now() - lastCleanupAt >= DRIVE_CLEANUP_INTERVAL_MS
        if (shouldCleanup) {
          try {
            const result = await cleanupUnavailableVideos(merged, apiKey)
            merged = result.series
            removedUnavailable = result.removedIds.length
            markedUnavailableParts = result.markedParts
            saveState({
              lastCleanupAt: Date.now(),
              lastCleanupResult: {
                removedSeries: removedUnavailable,
                unavailableParts: markedUnavailableParts
              }
            })
          } catch (error) {
            console.warn('[cdramalist]', error)
          }
        }

        let fileId = remote?.fileId ?? null

        if (
          !remote ||
          syncSignature(merged, mergedTags, mergedCollections) !==
            syncSignature(remote.series, remote.tags, remote.collections ?? [])
        ) {
          fileId = await pushToDrive(
            token,
            merged,
            mergedTags,
            fileId,
            mergedCollections,
            false,
            getYouTubeUsage()
          )
        }

        fileIdRef.current = fileId
        lastSyncedSeriesRef.current = merged
        lastSyncedTagsRef.current = mergedTags
        lastSyncedCollectionsRef.current = mergedCollections
        void saveSyncBase({
          series: merged,
          tags: mergedTags,
          collections: mergedCollections
        }).catch((cause) => {
          console.warn('[cdramalist]', cause)
        })
        setLastSyncedSignature(syncSignature(merged, mergedTags, mergedCollections))
        setSeries((current) =>
          pruneSeriesTags(mergeSeriesCollections(current, merged, local), mergedTags)
        )
        setTags((current) => mergeTagCollections(current, mergedTags, localTags))
        setCollections(mergedCollections)
        saveState({
          fileId: fileId ?? undefined,
          lastSyncedAt: Date.now(),
          enabled: true
        })
        connectedRef.current = true
        setConnected(true)
        setStatus('synced')

        if (!silent) {
          const notes: string[] = []
          if (autoMergedConflict) {
            notes.push('Se combinaron cambios de este dispositivo y de Google Drive.')
          }
          if (autoTaggedCount > 0) {
            notes.push(
              `Se autoetiquetaron ${autoTaggedCount} ${autoTaggedCount === 1 ? 'serie pendiente' : 'series pendientes'}.`
            )
          }
          if (removedUnavailable > 0) {
            notes.push(
              `Se eliminaron ${removedUnavailable} ${removedUnavailable === 1 ? 'serie cuyos vídeos ya no están disponibles' : 'series cuyos vídeos ya no están disponibles'}.`
            )
          }
          if (markedUnavailableParts > 0) {
            notes.push(
              `Se marcaron ${markedUnavailableParts} ${markedUnavailableParts === 1 ? 'parte no disponible' : 'partes no disponibles'}.`
            )
          }
          const cleanupNote = notes.length > 0 ? ` ${notes.join(' ')}` : ''
          setMessage({
            kind: autoMergedConflict ? 'info' : 'ok',
            text: remote
              ? `Sincronizadas ${merged.filter((item) => !item.deletedAt).length} series con Google Drive.${cleanupNote}`
              : `Subidas ${merged.filter((item) => !item.deletedAt).length} series a Google Drive.${cleanupNote}`
          })
        }

        return true
      } catch (cause) {
        handleDriveError(cause)
        return false
      } finally {
        runningRef.current = false
        setBusy(false)
      }
    },
    [apiKey, handleDriveError, saveState, setCollections, setSeries, setTags, connectedRef]
  )

  const connect = useCallback(async (): Promise<boolean> => {
    if (!clientId) {
      setStatus('error')
      setMessage({
        kind: 'error',
        text: t('sync.connect_missing_client_id')
      })
      return false
    }

    if (runningRef.current) return false

    runningRef.current = true
    setBusy(true)
    setStatus('connecting')
    setMessage(null)

    try {
      const token = await authenticate('')
      runningRef.current = false
      setBusy(false)
      return await syncWithToken(token)
    } catch (cause) {
      runningRef.current = false
      setBusy(false)
      connectedRef.current = false
      setConnected(false)
      handleDriveError(cause)
      return false
    }
  }, [clientId, authenticate, handleDriveError, syncWithToken, connectedRef])

  const syncNow = useCallback(
    async (seriesOverride?: Series[], tagsOverride?: Tag[]) => {
      if (!connectedRef.current) {
        return connect()
      }

      try {
        const token = await getToken('none')
        return await syncWithToken(token, false, seriesOverride, tagsOverride)
      } catch (cause) {
        handleDriveError(cause)
        return false
      }
    },
    [connect, getToken, handleDriveError, syncWithToken, connectedRef]
  )

  const upload = useCallback(async () => {
    if (runningRef.current) return

    if (!connectedRef.current) {
      runningRef.current = true
      setBusy(true)
      setStatus('connecting')
      setMessage(null)
      try {
        await authenticate('')
      } catch (cause) {
        runningRef.current = false
        setBusy(false)
        connectedRef.current = false
        setConnected(false)
        handleDriveError(cause)
        return
      }
      runningRef.current = false
      setBusy(false)
    }

    if (runningRef.current) return

    const count = seriesRef.current.filter((item) => !item.deletedAt).length
    const confirmed = window.confirm(
      `Se reemplazará el archivo de Google Drive con tus ${count} series locales. ¿Continuar?`
    )
    if (!confirmed) return

    runningRef.current = true
    setBusy(true)
    setStatus('syncing')
    setMessage(null)

    try {
      const token = await getToken('')
      const current = seriesRef.current
      const currentTags = tagsRef.current
      const currentCollections = collectionsRef.current
      const fileId = await pushToDrive(
        token,
        current,
        currentTags,
        fileIdRef.current,
        currentCollections,
        false,
        getYouTubeUsage()
      )

      fileIdRef.current = fileId
      lastSyncedSeriesRef.current = current
      lastSyncedTagsRef.current = currentTags
      lastSyncedCollectionsRef.current = currentCollections
      setLastSyncedSignature(syncSignature(current, currentTags, currentCollections))
      saveState({ fileId, lastSyncedAt: Date.now(), enabled: true })
      setStatus('synced')
      setMessage({
        kind: 'ok',
        text: t('sync.upload_success')
      })
    } catch (cause) {
      handleDriveError(cause)
    } finally {
      runningRef.current = false
      setBusy(false)
    }
  }, [authenticate, getToken, handleDriveError, saveState, connectedRef])

  const download = useCallback(async () => {
    if (runningRef.current) return

    if (!connectedRef.current) {
      runningRef.current = true
      setBusy(true)
      setStatus('connecting')
      setMessage(null)
      try {
        await authenticate('')
      } catch (cause) {
        runningRef.current = false
        setBusy(false)
        connectedRef.current = false
        setConnected(false)
        handleDriveError(cause)
        return
      }
      runningRef.current = false
      setBusy(false)
    }

    if (runningRef.current) return

    runningRef.current = true
    setBusy(true)
    setStatus('syncing')
    setMessage(null)

    try {
      const token = await getToken('')
      const remote = await pullFromDrive(token)
      adoptYouTubeUsage(remote?.youtubeUsage)

      if (!remote) {
        setStatus('synced')
        setMessage({
          kind: 'info',
          text: t('sync.download_no_data')
        })
        return
      }

      const localCount = seriesRef.current.filter((item) => !item.deletedAt).length
      const remoteCount = remote.series.filter((item) => !item.deletedAt).length
      const confirmed = window.confirm(
        `Se reemplazarán tus ${localCount} series locales por las ${remoteCount} de Google Drive. ¿Continuar?`
      )

      if (!confirmed) {
        setStatus('synced')
        return
      }

      try {
        await saveLocalSnapshot({
          label: 'restore',
          createdAt: Date.now(),
          series: seriesRef.current,
          tags: tagsRef.current,
          collections: collectionsRef.current,
          history: []
        })
      } catch (cause) {
        console.warn('[cdramalist]', cause)
      }

      fileIdRef.current = remote.fileId
      lastSyncedSeriesRef.current = remote.series
      lastSyncedTagsRef.current = remote.tags
      lastSyncedCollectionsRef.current = remote.collections ?? []
      void saveSyncBase({
        series: remote.series,
        tags: remote.tags,
        collections: remote.collections ?? []
      }).catch((cause) => {
        console.warn('[cdramalist]', cause)
      })
      pendingConflictRef.current = null
      setConflict(null)
      setSeries(pruneSeriesTags(remote.series, remote.tags))
      setTags(remote.tags)
      setCollections(remote.collections ?? [])
      setLastSyncedSignature(
        syncSignature(remote.series, remote.tags, remote.collections ?? [])
      )
      saveState({
        fileId: remote.fileId,
        lastSyncedAt: Date.now(),
        enabled: true
      })
      setStatus('synced')
      setMessage({
        kind: 'ok',
        text: `Descargadas ${remoteCount} series de Google Drive.`
      })
    } catch (cause) {
      handleDriveError(cause)
    } finally {
      runningRef.current = false
      setBusy(false)
    }
  }, [
    authenticate,
    getToken,
    handleDriveError,
    saveState,
    setCollections,
    setSeries,
    setTags,
    connectedRef
  ])

  const pullAndPush = useCallback(async () => {
    if (!connectedRef.current || runningRef.current) return

    try {
      const token = await getToken('none')
      await syncWithToken(token, true)
    } catch (cause) {
      handleDriveError(cause)
    }
  }, [getToken, handleDriveError, syncWithToken, connectedRef])

  const disconnect = useCallback(() => {
    const confirmed = window.confirm(t('sync.disconnect_confirm'))
    if (!confirmed) return

    revokeCurrentToken()
    fileIdRef.current = null
    lastSyncedSeriesRef.current = null
    lastSyncedTagsRef.current = null
    lastSyncedCollectionsRef.current = null
    pendingConflictRef.current = null
    setConflict(null)
    setConnected(false)
    setLastSyncedSignature(null)
    setStatus('disconnected')
    setMessage({
      kind: 'info',
      text: t('sync.disconnect_success')
    })
    saveState({
      enabled: false,
      email: undefined,
      fileId: undefined,
      lastSyncedAt: undefined
    })
  }, [revokeCurrentToken, saveState])

  const setAuto = useCallback((auto: boolean) => saveState({ auto }), [saveState])

  useEffect(() => {
    if (restoredRef.current || !clientId || !state.enabled) return
    if (connectedRef.current) return

    restoredRef.current = true

    void (async () => {
      setStatus('connecting')

      try {
        const token = await authenticate('none')
        await syncWithToken(token, true)
      } catch (cause) {
        handleDriveError(cause)
      }
    })()
  }, [clientId, state.enabled, authenticate, syncWithToken, handleDriveError, connectedRef])

  useEffect(() => {
    if (!connected || !state.auto || busy || conflict) return
    if (lastSyncedSignature !== null && signature === lastSyncedSignature) return

    if (
      lastSyncedSignature === null &&
      status === 'error' &&
      lastAutoSyncAttemptRef.current === signature
    ) {
      return
    }

    const timer = window.setTimeout(() => {
      lastAutoSyncAttemptRef.current = signature
      void pullAndPush()
    }, AUTO_SYNC_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [
    connected,
    state.auto,
    busy,
    conflict,
    status,
    lastSyncedSignature,
    signature,
    pullAndPush
  ])

  useEffect(() => {
    if (!clientId || !state.enabled) return

    const checkConnection = () => {
      if (document.visibilityState !== 'visible') return
      if (runningRef.current) return

      if (connectedRef.current) {
        void pullAndPush()
        return
      }

      void (async () => {
        setStatus('connecting')
        try {
          const token = await authenticate('none')
          await syncWithToken(token, true)
        } catch (cause) {
          handleDriveError(cause)
        }
      })()
    }

    document.addEventListener('visibilitychange', checkConnection)
    return () => document.removeEventListener('visibilitychange', checkConnection)
  }, [
    clientId,
    state.enabled,
    authenticate,
    syncWithToken,
    pullAndPush,
    handleDriveError,
    connectedRef
  ])

  const resolveConflict = useCallback(
    async (choice: DriveConflictChoice) => {
      const pending = pendingConflictRef.current
      if (!pending || runningRef.current) return

      runningRef.current = true
      setBusy(true)
      setStatus('syncing')
      setMessage(null)

      try {
        const chosenSeries =
          choice === 'local'
            ? pending.localSeries
            : choice === 'remote'
              ? pending.remoteSeries
              : pending.mergedSeries
        const chosenTags =
          choice === 'local'
            ? pending.localTags
            : choice === 'remote'
              ? pending.remoteTags
              : pending.mergedTags

        if (choice === 'remote') {
          await saveLocalSnapshot({
            label: 'restore',
            createdAt: Date.now(),
            series: pending.localSeries,
            tags: pending.localTags,
            collections: pending.localCollections,
            history: []
          })
        }

        const chosenCollections =
          choice === 'local'
            ? pending.localCollections
            : choice === 'remote'
              ? pending.remoteCollections
              : pending.mergedCollections
        const fileId = await pushToDrive(
          pending.token,
          chosenSeries,
          chosenTags,
          pending.fileId,
          chosenCollections,
          false,
          getYouTubeUsage()
        )
        fileIdRef.current = fileId
        lastSyncedSeriesRef.current = chosenSeries
        lastSyncedTagsRef.current = chosenTags
        lastSyncedCollectionsRef.current = chosenCollections
        void saveSyncBase({
          series: chosenSeries,
          tags: chosenTags,
          collections: chosenCollections
        }).catch((cause) => {
          console.warn('[cdramalist]', cause)
        })
        setLastSyncedSignature(syncSignature(chosenSeries, chosenTags, chosenCollections))
        setSeries(pruneSeriesTags(chosenSeries, chosenTags))
        setTags(chosenTags)
        setCollections(chosenCollections)
        saveState({ fileId: fileId ?? undefined, lastSyncedAt: Date.now(), enabled: true })
        pendingConflictRef.current = null
        setConflict(null)
        connectedRef.current = true
        setConnected(true)
        setStatus('synced')
        setMessage({
          kind: 'ok',
          text:
            choice === 'merge'
              ? t('sync.conflict.resolved_merge')
              : choice === 'local'
                ? t('sync.conflict.resolved_local')
                : t('sync.conflict.resolved_remote')
        })
      } catch (cause) {
        handleDriveError(cause)
      } finally {
        runningRef.current = false
        setBusy(false)
      }
    },
    [handleDriveError, saveState, setCollections, setSeries, setTags, connectedRef]
  )

  return {
    configured: Boolean(clientId),
    connected,
    auto: state.auto,
    dirty,
    busy,
    status,
    email: state.email ?? null,
    lastSyncedAt: state.lastSyncedAt ?? null,
    lastCleanupAt: state.lastCleanupAt ?? null,
    lastCleanupResult: state.lastCleanupResult ?? null,
    message,
    conflict,
    connect,
    disconnect,
    syncNow,
    upload,
    download,
    resolveConflict,
    setAuto
  }
}
