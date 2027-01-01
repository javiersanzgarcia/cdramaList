import {
  applyPartMeta,
  clearPlaybackPositions,
  createSeries,
  mergeAliasesWithParts,
  mergeSeries,
  reconcileCompletedStatus,
  resolveSeriesForSave,
  setPlaybackPosition
} from '@/features/series/services/series'
import { reorderParts, reorderPartsByIds } from '@/features/series/services/parts'
import { autoTagIdsForTitle } from '@/features/tags/services/tags'
import { useAppStore } from '@/store/appStore'
import { appendHistory, createHistoryEntry } from '@/features/series/services/history'
import { t } from '@/i18n'

import type { Dispatch, SetStateAction } from 'react'
import type {
  Part,
  PartMetaPatch,
  Series,
  SeriesDraft,
  SeriesOriginCountry,
  SeriesStatus
} from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { PlayerState } from '@/types/app'

interface UseSeriesEditorActionsOptions {
  series: Series[]
  setSeries: Dispatch<SetStateAction<Series[]>>
  tags: Tag[]
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  setAddTargetId: Dispatch<SetStateAction<string | null>>
  setAddOpen: Dispatch<SetStateAction<boolean>>
}

export function useSeriesEditorActions({
  series,
  setSeries,
  tags,
  setSelectedSeriesId,
  setPlayer,
  setAddTargetId,
  setAddOpen
}: UseSeriesEditorActionsOptions) {
  const setHistory = useAppStore((state) => state.setHistory)

  function updateSeries(updater: (current: Series[]) => Series[]) {
    setSeries((current) => updater(current))
  }

  function openSeries(item: Series) {
    setSelectedSeriesId(item.id)
  }

  function playSeries(item: Series, index: number) {
    const safeIndex = Math.min(Math.max(index, 0), Math.max(item.parts.length - 1, 0))
    setPlayer({ seriesId: item.id, index: safeIndex })
    const now = Date.now()
    updateSeries((current) =>
      current.map((existing) =>
        existing.id === item.id
          ? { ...existing, lastOpenedAt: now, lastWatchedAt: now, updatedAt: now }
          : existing
      )
    )
    setHistory((current) =>
      appendHistory(
        current,
        createHistoryEntry(
          item.id,
          item.title,
          'progress',
          `Reproducción iniciada en la parte ${index + 1}.`
        )
      )
    )
  }

  function savePosition(seriesId: string, videoId: string, seconds: number) {
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== seriesId || item.watched.includes(videoId) || item.deletedAt)
          return item
        const next = setPlaybackPosition(item, videoId, seconds)
        if (next === item) return item
        return { ...next, lastWatchedAt: Date.now() }
      })
    )
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            seriesId,
            item.title,
            'progress',
            `Posición guardada en ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}.`
          )
        )
      )
    }
  }

  function toggleFavorite(id: string) {
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        const favorite = !item.favorite
        return {
          ...item,
          favorite,
          superFavorite: favorite ? item.superFavorite : false,
          updatedAt: Date.now()
        }
      })
    )
  }

  function toggleSuperFavorite(id: string) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === id && item.favorite
          ? { ...item, superFavorite: !item.superFavorite, updatedAt: Date.now() }
          : item
      )
    )
  }

  function setSeriesThumbnail(id: string, thumbnail: string) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === id ? { ...item, thumbnail, updatedAt: Date.now() } : item
      )
    )
  }

  function setSeriesStatus(id: string, status: SeriesStatus) {
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id) return item

        const partIds = item.parts.map((part) => part.videoId)
        const watchedAll =
          partIds.length > 0 && partIds.every((videoId) => item.watched.includes(videoId))
        const watched =
          status === 'completed'
            ? [...new Set([...item.watched, ...partIds])]
            : watchedAll
              ? []
              : item.watched
        const sameWatched =
          watched.length === item.watched.length &&
          watched.every((videoId) => item.watched.includes(videoId))
        if (status === item.status && sameWatched) return item

        const changed: Series = { ...item, status, watched, updatedAt: Date.now() }
        return sameWatched ? changed : clearPlaybackPositions(changed)
      })
    )
  }

  function updateAliases(id: string, aliases: string[]) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === id ? { ...item, aliases, updatedAt: Date.now() } : item
      )
    )
  }

  function updateOriginCountry(id: string, originCountry: SeriesOriginCountry) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, originCountry, originCountryManual: true, updatedAt: Date.now() }
          : item
      )
    )
  }

  function updatePartMeta(seriesId: string, videoId: string, patch: PartMetaPatch) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === seriesId ? applyPartMeta(item, videoId, patch) : item
      )
    )
  }

  function updateTitle(id: string, title: string) {
    const nextTitle = title.trim().replace(/\s+/g, ' ')
    if (nextTitle.length < 2) return

    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id || nextTitle === item.title) return item

        return {
          ...item,
          title: nextTitle,
          aliases: mergeAliasesWithParts(item.aliases, item.parts, nextTitle),
          updatedAt: Date.now()
        }
      })
    )
  }

  function updateSeriesNote(id: string, note: string) {
    const nextNote = note.trim().slice(0, 500) || undefined
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        if ((item.note ?? undefined) === nextNote) return item
        return { ...item, note: nextNote, updatedAt: Date.now() }
      })
    )
  }

  function updateSeriesRating(id: string, rating: number | undefined) {
    const nextRating =
      typeof rating === 'number' && Number.isInteger(rating) && rating >= 1 && rating <= 5
        ? rating
        : undefined
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        if (item.rating === nextRating) return item
        return { ...item, rating: nextRating, updatedAt: Date.now() }
      })
    )
  }

  function setWatched(seriesId: string, videoId: string, watched: boolean) {
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== seriesId) return item

        const already = item.watched.includes(videoId)
        if (already === watched) return item

        const nextWatched = watched
          ? [...item.watched, videoId]
          : item.watched.filter((id) => id !== videoId)
        const coversAll =
          item.parts.length > 0 &&
          item.parts.every((part) => nextWatched.includes(part.videoId))
        const changed: Series = {
          ...item,
          watched: nextWatched,
          status: coversAll || item.status === 'completed' ? undefined : item.status,
          updatedAt: Date.now()
        }
        return watched ? clearPlaybackPositions(changed, [videoId]) : changed
      })
    )
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            seriesId,
            item.title,
            'progress',
            watched ? t('series.history.marked_watched') : t('series.history.marked_unwatched')
          )
        )
      )
    }
  }

  function movePart(seriesId: string, fromIndex: number, toIndex: number) {
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    updateSeries((current) =>
      current.map((item) =>
        item.id === seriesId
          ? {
              ...item,
              parts: reorderParts(item.parts, fromIndex, toIndex),
              updatedAt: Date.now()
            }
          : item
      )
    )
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            seriesId,
            item.title,
            'moved',
            `Parte movida de la posición ${fromIndex + 1} a ${toIndex + 1}.`
          )
        )
      )
    }
  }

  function reorderPartsBulk(seriesId: string, orderedIds: string[]) {
    updateSeries((current) =>
      current.map((item) =>
        item.id === seriesId
          ? {
              ...item,
              parts: reorderPartsByIds(item.parts, orderedIds),
              updatedAt: Date.now()
            }
          : item
      )
    )
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            seriesId,
            item.title,
            'moved',
            `Se reordenaron ${orderedIds.length} partes.`
          )
        )
      )
    }
  }

  function removePart(seriesId: string, videoId: string) {
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== seriesId) return item
        if (!item.parts.some((part) => part.videoId === videoId)) return item

        const parts = item.parts.filter((part) => part.videoId !== videoId)
        const watched = item.watched.filter((id) => id !== videoId)
        const removedAt = Date.now()

        return {
          ...item,
          parts,
          watched,
          removedParts: { ...(item.removedParts ?? {}), [videoId]: removedAt },
          discardedCandidates: [...new Set([...(item.discardedCandidates ?? []), videoId])],
          status: reconcileCompletedStatus(item.status, watched, parts),
          updatedAt: removedAt
        }
      })
    )
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(seriesId, item.title, 'removed', t('series.history.part_removed'))
        )
      )
    }
  }

  function removeUnavailableParts(seriesId: string) {
    const item = series.find((seriesItem) => seriesItem.id === seriesId)
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== seriesId) return item
        const unavailableIds = item.parts
          .filter((part) => part.unavailable)
          .map((part) => part.videoId)
        if (unavailableIds.length === 0) return item

        const removedSet = new Set(unavailableIds)
        const parts = item.parts.filter((part) => !removedSet.has(part.videoId))
        const watched = item.watched.filter((id) => !removedSet.has(id))
        const removedAt = Date.now()
        const removedParts = { ...(item.removedParts ?? {}) }
        for (const videoId of unavailableIds) removedParts[videoId] = removedAt

        return {
          ...item,
          parts,
          watched,
          removedParts,
          discardedCandidates: [
            ...new Set([...(item.discardedCandidates ?? []), ...unavailableIds])
          ],
          status: reconcileCompletedStatus(item.status, watched, parts),
          updatedAt: removedAt
        }
      })
    )
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            seriesId,
            item.title,
            'removed',
            t('series.history.unavailable_parts_removed')
          )
        )
      )
    }
  }

  function handleSave(draft: SeriesDraft, title: string, parts: Part[]) {
    const existing = resolveSeriesForSave(series, draft, title)

    if (existing) {
      updateSeries((current) =>
        current.map((item) =>
          item.id === existing.id ? mergeSeries(item, draft, title, parts) : item
        )
      )
      setSelectedSeriesId(existing.id)
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            existing.id,
            existing.title,
            'added',
            `Se añadieron ${parts.length} ${parts.length === 1 ? 'parte' : 'partes'}.`
          )
        )
      )
    } else {
      const created = createSeries(draft, title, parts)
      const tagIds = autoTagIdsForTitle(created.title, tags)
      const seriesToAdd = tagIds.length > 0 ? { ...created, tagIds } : created
      updateSeries((current) => [seriesToAdd, ...current])
      setSelectedSeriesId(created.id)
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(
            created.id,
            created.title,
            'created',
            t('series.history.series_created')
          )
        )
      )
    }

    setAddOpen(false)
    setAddTargetId(null)
  }

  function deleteSeries(id: string) {
    const item = series.find((seriesItem) => seriesItem.id === id)
    updateSeries((current) =>
      current.map((item) =>
        item.id === id ? { ...item, deletedAt: Date.now(), updatedAt: Date.now() } : item
      )
    )
    setSelectedSeriesId((current) => (current === id ? null : current))
    setPlayer((current) => (current?.seriesId === id ? null : current))
    setAddTargetId((current) => (current === id ? null : current))
    setAddOpen(false)
    if (item) {
      setHistory((current) =>
        appendHistory(
          current,
          createHistoryEntry(id, item.title, 'removed', t('series.history.series_deleted'))
        )
      )
    }
  }

  function handleAddParts(item: Series) {
    setSelectedSeriesId(item.id)
    setAddTargetId(item.id)
    setAddOpen(true)
  }

  return {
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
    setWatched,
    movePart,
    reorderPartsBulk,
    removePart,
    removeUnavailableParts,
    handleSave,
    deleteSeries,
    handleAddParts
  }
}
