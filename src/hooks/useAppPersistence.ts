import { useCallback, useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { APP_NAME } from '@/utils/constants'
import { buildSnapshot } from '@/features/sync/services/drive'
import { decryptBackup, encryptBackup } from '@/features/sync/services/backupCrypto'
import {
  clearLocalSnapshot,
  getLastLocalSnapshot,
  saveLocalSnapshot,
  type LocalSnapshot
} from '@/features/sync/services/localSnapshot'
import {
  mergeSeriesCollections,
  normalizeSeries,
  isSeries
} from '@/features/series/services/series'
import { mergeTagCollections, normalizeTags } from '@/features/tags/services/tags'
import type { Series, SeriesHistoryEntry } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { PlayerState } from '@/types/app'
import type { Filter, SeriesSort } from '@/features/series/types'
import type { ChapterCandidate } from '@/features/discovery/types'
import { mergeCollections, normalizeCollections } from '@/features/library/services/collections'
import type { SeriesCollection } from '@/features/library/types'
import { parseExternalLinks } from '@/features/discovery/services/externalImport'
import {
  discoverChannel,
  discoverPlaylist,
  discoverVideoSeries,
  fetchManualVideo
} from '@/features/discovery/services/youtubeDrafts'
import { parseYouTubeUrl, YouTubeError } from '@/features/discovery/services/youtube'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import {
  createSeries,
  mergeSeries,
  resolveSeriesForSave
} from '@/features/series/services/series'
import { autoTagIdsForTitle } from '@/features/tags/services/tags'

interface UseAppPersistenceOptions {
  allSeries: Series[]
  allTags: Tag[]
  collections: SeriesCollection[]
  history: SeriesHistoryEntry[]
  updateSeries: (updater: (current: Series[]) => Series[]) => void
  setTags: Dispatch<SetStateAction<Tag[]>>
  setCollections: Dispatch<SetStateAction<SeriesCollection[]>>
  setHistory: Dispatch<SetStateAction<SeriesHistoryEntry[]>>
  setTagFilter: Dispatch<SetStateAction<string>>
  setListFilter: Dispatch<SetStateAction<Filter>>
  setListQuery: Dispatch<SetStateAction<string>>
  setListSort: Dispatch<SetStateAction<SeriesSort>>
  setTagManagerOpen: Dispatch<SetStateAction<boolean>>
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  setReviewQueue: Dispatch<SetStateAction<string[]>>
  setReviewCandidates: Dispatch<SetStateAction<Record<string, ChapterCandidate[]>>>
  setReviewActiveId: Dispatch<SetStateAction<string | null>>
  setAddOpen: Dispatch<SetStateAction<boolean>>
  setAddTargetId: Dispatch<SetStateAction<string | null>>
}

function downloadSnapshot(text: string, encrypted: boolean) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${APP_NAME}-${new Date().toISOString().slice(0, 10)}${encrypted ? '-cifrado' : ''}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function useAppPersistence({
  allSeries,
  allTags,
  collections,
  history,
  updateSeries,
  setTags,
  setCollections,
  setHistory,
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
}: UseAppPersistenceOptions) {
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
  const [lastSnapshot, setLastSnapshot] = useState<LocalSnapshot | null>(null)

  useEffect(() => {
    void getLastLocalSnapshot()
      .then(setLastSnapshot)
      .catch((cause) => {
        console.warn('[cdramalist]', cause)
      })
  }, [])

  const rememberSnapshot = useCallback(
    async (label: LocalSnapshot['label']) => {
      const snapshot: LocalSnapshot = {
        label,
        createdAt: Date.now(),
        series: allSeries,
        tags: allTags,
        collections,
        history
      }
      try {
        await saveLocalSnapshot(snapshot)
        setLastSnapshot(snapshot)
      } catch (cause) {
        console.warn('[cdramalist]', cause)
      }
    },
    [allSeries, allTags, collections, history]
  )

  const reset = useCallback(async () => {
    await rememberSnapshot('reset')
    updateSeries(() => [])
    setTags([])
    setCollections([])
    setHistory([])
    setTagFilter('all')
    setListFilter('all')
    setListQuery('')
    setListSort('recent')
    setTagManagerOpen(false)
    setSelectedSeriesId(null)
    setPlayer(null)
    setReviewQueue([])
    setReviewCandidates({})
    setReviewActiveId(null)
    setAddOpen(false)
    setAddTargetId(null)
  }, [
    rememberSnapshot,
    setAddOpen,
    setAddTargetId,
    setListFilter,
    setListQuery,
    setListSort,
    setPlayer,
    setReviewActiveId,
    setReviewCandidates,
    setReviewQueue,
    setSelectedSeriesId,
    setTagFilter,
    setTagManagerOpen,
    setTags,
    setCollections,
    setHistory,
    updateSeries
  ])

  const exportData = useCallback(async () => {
    const payload = await buildSnapshot(allSeries, allTags, collections)
    downloadSnapshot(JSON.stringify(payload, null, 2), false)
  }, [allSeries, allTags, collections])

  const exportEncryptedData = useCallback(
    async (passphrase: string) => {
      const payload = await buildSnapshot(allSeries, allTags, collections)
      const text = await encryptBackup(JSON.stringify(payload), passphrase)
      downloadSnapshot(text, true)
    },
    [allSeries, allTags, collections]
  )

  const applyImported = useCallback(
    async (parsed: unknown) => {
      let raw: unknown[] | null = null
      let rawTags: unknown[] = []
      let rawCollections: unknown[] = []

      if (Array.isArray(parsed)) {
        raw = parsed
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { series?: unknown }).series)
      ) {
        const record = parsed as {
          series: unknown[]
          tags?: unknown
          collections?: unknown
        }
        raw = record.series
        rawTags = Array.isArray(record.tags) ? record.tags : []
        rawCollections = Array.isArray(record.collections) ? record.collections : []
      }

      if (!raw) throw new Error('Formato no reconocido')

      const imported = raw.filter(isSeries).map(normalizeSeries)
      if (imported.length === 0) throw new Error('Sin series válidas')

      const importedTags = normalizeTags(rawTags)
      const importedCollections = normalizeCollections(rawCollections)
      await rememberSnapshot('import')
      updateSeries((current) => mergeSeriesCollections(current, imported))
      if (importedTags.length > 0) {
        setTags((current) => mergeTagCollections(current, importedTags))
      }
      if (importedCollections.length > 0) {
        setCollections((current) => mergeCollections(current, importedCollections))
      }

      const importedCount = imported.filter((item) => !item.deletedAt).length
      window.alert(
        `Se ${importedCount === 1 ? 'ha importado 1 serie' : `han importado ${importedCount} series`}.`
      )
    },
    [rememberSnapshot, setCollections, setTags, updateSeries]
  )

  const importData = useCallback(
    async (file: File) => {
      try {
        await applyImported(JSON.parse(await file.text()) as unknown)
      } catch (error) {
        console.warn('[cdramalist]', error)
        window.alert(
          'No se pudo importar el archivo. Asegúrate de que es una copia exportada por CdramaList.'
        )
      }
    },
    [applyImported]
  )

  const importEncryptedData = useCallback(
    async (file: File, passphrase: string) => {
      try {
        const text = await decryptBackup(await file.text(), passphrase)
        await applyImported(JSON.parse(text) as unknown)
      } catch (error) {
        console.warn('[cdramalist]', error)
        window.alert(
          'No se pudo importar la copia cifrada. Comprueba la contraseña y que el archivo es una copia cifrada de CdramaList.'
        )
      }
    },
    [applyImported]
  )

  const importLinks = useCallback(
    async (text: string): Promise<number> => {
      const links = parseExternalLinks(text)
      if (links.length === 0) throw new Error('Añade al menos un enlace de YouTube.')

      let imported = 0
      for (const link of links) {
        const parsed = parseYouTubeUrl(link)
        if (!parsed) throw new YouTubeError('Hay un enlace de YouTube no válido.')

        let draft
        if (parsed.videoId) {
          draft = youtubeConfigured
            ? await discoverVideoSeries(parsed.videoId, apiKey)
            : await fetchManualVideo(parsed.videoId)
        } else if (parsed.playlistId) {
          if (!youtubeConfigured) {
            throw new YouTubeError('Necesitas el proxy de YouTube para importar listas.')
          }
          draft = await discoverPlaylist(parsed.playlistId, apiKey)
        } else if (parsed.channelId || parsed.channelHandle || parsed.channelUser) {
          if (!youtubeConfigured) {
            throw new YouTubeError('Necesitas el proxy de YouTube para importar canales.')
          }
          draft = await discoverChannel(parsed, apiKey)
        } else {
          throw new YouTubeError('No se ha reconocido el enlace.')
        }

        const title = draft.title
        const parts = draft.parts
        updateSeries((current) => {
          const existing = resolveSeriesForSave(current, draft, title)
          if (existing) {
            return current.map((item) =>
              item.id === existing.id ? mergeSeries(item, draft, title, parts) : item
            )
          }
          const created = createSeries(draft, title, parts)
          const tagIds = autoTagIdsForTitle(created.title, allTags)
          return [{ ...created, ...(tagIds.length > 0 ? { tagIds } : {}) }, ...current]
        })
        imported += 1
      }

      return imported
    },
    [allTags, apiKey, updateSeries, youtubeConfigured]
  )

  const undoLastChange = useCallback(async () => {
    const snapshot =
      lastSnapshot ??
      (await getLastLocalSnapshot().catch((cause) => {
        console.warn('[cdramalist]', cause)
        return null
      }))
    if (!snapshot) return false

    updateSeries(() => snapshot.series)
    setTags(snapshot.tags)
    setCollections(snapshot.collections ?? [])
    setHistory(snapshot.history ?? [])
    setSelectedSeriesId(null)
    setPlayer(null)
    setReviewQueue([])
    setReviewCandidates({})
    setReviewActiveId(null)
    setAddOpen(false)
    setAddTargetId(null)

    try {
      await clearLocalSnapshot()
    } catch (cause) {
      console.warn('[cdramalist]', cause)
    }
    setLastSnapshot(null)
    return true
  }, [
    lastSnapshot,
    setAddOpen,
    setAddTargetId,
    setPlayer,
    setReviewActiveId,
    setReviewCandidates,
    setReviewQueue,
    setSelectedSeriesId,
    setCollections,
    setHistory,
    setTags,
    updateSeries
  ])

  return {
    reset,
    exportData,
    exportEncryptedData,
    importData,
    importEncryptedData,
    importLinks,
    undoLastChange,
    lastSnapshot
  }
}
