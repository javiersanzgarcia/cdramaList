import { useRef } from 'react'
import type { ChapterCandidate, SeriesRefreshResult } from '@/features/discovery/types'
import { candidateToPart } from '@/features/discovery/services/youtubeDrafts'
import { discoverSeriesUpdates } from '@/features/discovery/services/seriesUpdates'
import { fetchVideosByIds, YouTubeError } from '@/features/discovery/services/youtubeApi'
import {
  FAVORITES_MAX_GLOBAL_SEARCHES,
  YOUTUBE_CHANNEL_FALLBACK
} from '@/features/discovery/services/constants'
import { reorderParts, sortParts } from '@/features/series/services/parts'
import { shouldRedetectOriginCountry } from '@/features/series/services/origin'
import {
  applyPartDurations,
  applyPartMeta,
  clearPlaybackPositions,
  clearRemovedParts,
  createSeries,
  filterRemovedParts,
  learnKeywordConfidence,
  mergeAliasesWithParts,
  mergeParts,
  mergeSeries,
  reconcileCompletedStatus,
  selectFavoritesForRefresh,
  setPlaybackPosition
} from '@/features/series/services/series'
import { autoTagIdsForTitle } from '@/features/tags/services/tags'
import type {
  Part,
  PartMetaPatch,
  RefreshFavoritesResult,
  Series,
  SeriesDraft,
  SeriesOriginCountry,
  SeriesStatus,
  UseSeriesActionsOptions
} from '@/features/series/types'

export function useSeriesActions({
  series,
  setSeries,
  tags,
  apiKey,
  semanticEndpoint,
  drive,
  setSelectedSeriesId,
  setPlayer,
  setAddTargetId,
  setAddOpen
}: UseSeriesActionsOptions) {
  // Evita que el lote de favoritas se lance dos veces mientras sigue en curso,
  // aunque la vista que lo inició se haya desmontado y vuelto a montar.
  const favoritesRunningRef = useRef(false)
  // Vídeos cuya duración ya se ha intentado obtener en esta sesión. Evita
  // repetir la petición en cada apertura (y la duplicidad entre la ficha y el
  // reproductor), sobre todo cuando YouTube no devuelve metadatos.
  const durationAttemptsRef = useRef(new Set<string>())

  function updateSeries(updater: (current: Series[]) => Series[]) {
    setSeries((current) => updater(current))
  }

  function openSeries(item: Series) {
    // Abrir la serie no cuenta como progreso: solo reproducir una parte
    // cambia el estado automático a «en curso».
    setSelectedSeriesId(item.id)
  }

  function playSeries(item: Series, index: number) {
    const safeIndex = Math.min(Math.max(index, 0), Math.max(item.parts.length - 1, 0))

    setPlayer({ seriesId: item.id, index: safeIndex })
    // Reproducir no elige estado: «en curso»/«completada» se deducen del
    // progreso y de `lastOpenedAt`, así que un estado manual nunca se pisa.
    updateSeries((current) =>
      current.map((existing) =>
        existing.id === item.id
          ? { ...existing, lastOpenedAt: Date.now(), updatedAt: Date.now() }
          : existing
      )
    )
  }

  /** Guarda la posición real de un vídeo para reanudarla después. */
  function savePosition(seriesId: string, videoId: string, seconds: number) {
    updateSeries((current) =>
      current.map((item) => {
        // Una parte ya vista empieza siempre desde cero: evita que un evento
        // tardío del reproductor reescriba la posición que acabamos de borrar.
        if (item.id !== seriesId || item.watched.includes(videoId) || item.deletedAt)
          return item
        return setPlaybackPosition(item, videoId, seconds)
      })
    )
  }

  function toggleFavorite(id: string) {
    updateSeries((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        const favorite = !item.favorite
        return {
          ...item,
          favorite,
          // Al quitar la favorita también se quita la superfavorita: no puede
          // quedar una marca que ya no se revisa.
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

  /** Cambia la portada de la serie por la de otra de sus partes. */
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

        // «Completada» da por vistas todas las partes; cualquier otro estado
        // deja de estarlo, para que el estado y el progreso no se contradigan
        // (una serie no completada nunca puede estar al 100 %).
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
        // Cambiar el progreso desde cero (completar o reiniciar) descarta los
        // puntos de reanudación: la serie debe verse desde el principio.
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

  async function fillMissingDurations(item: Series): Promise<void> {
    if (!apiKey) return

    // Además de la duración, se completa el canal de cada parte: así las series
    // antiguas muestran todos sus canales en la ficha sin gastar búsquedas.
    const missing = item.parts.filter(
      (part) =>
        (part.durationSeconds == null ||
          (!part.channelId && !part.channelUrl && !part.channelTitle)) &&
        !durationAttemptsRef.current.has(part.videoId)
    )
    if (missing.length === 0) return

    const videoIds = missing.map((part) => part.videoId)
    // Se marcan antes de pedirlas para que abrir la ficha y el reproductor a la
    // vez no lance la misma petición dos veces.
    for (const videoId of videoIds) durationAttemptsRef.current.add(videoId)

    try {
      const metas = await fetchVideosByIds(videoIds, apiKey)
      if (metas.size === 0) return

      updateSeries((current) =>
        current.map((existing) =>
          existing.id === item.id ? applyPartDurations(existing, metas) : existing
        )
      )
    } catch {
      // La duración es informativa: si falla (por ejemplo, sin conexión) se
      // permite reintentar más tarde en vez de darla por perdida.
      for (const videoId of videoIds) {
        durationAttemptsRef.current.delete(videoId)
      }
    }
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

  function setWatched(seriesId: string, videoId: string, watched: boolean) {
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
          // El estado se deduce del progreso: al cubrir (o dejar de cubrir)
          // todas las partes se descarta el estado manual para que no quede una
          // serie «completada» a medias. Otro estado manual se respeta.
          status: coversAll || item.status === 'completed' ? undefined : item.status,
          updatedAt: Date.now()
        }
        // Marcar una parte como vista descarta su punto de reanudación.
        return watched ? clearPlaybackPositions(changed, [videoId]) : changed
      })
    )
  }

  function movePart(seriesId: string, fromIndex: number, toIndex: number) {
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
  }

  function removePart(seriesId: string, videoId: string) {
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
          // La parte quitada deja de contar como vista aunque lo estuviera.
          watched,
          // Lápida de la parte: impide que el merge de la sincronización la
          // re-añada desde otra copia que todavía la tenga. Se levanta sola si
          // la parte se vuelve a añadir después.
          removedParts: { ...(item.removedParts ?? {}), [videoId]: removedAt },
          // Además no se vuelve a proponer en las búsquedas de capítulos.
          discardedCandidates: [...new Set([...(item.discardedCandidates ?? []), videoId])],
          // Al cambiar las partes, un «completada» manual puede haber dejado de
          // cubrir la serie; el automático se recalcula solo con seriesStatus.
          status: reconcileCompletedStatus(item.status, watched, parts),
          updatedAt: removedAt
        }
      })
    )
  }

  function handleSave(draft: SeriesDraft, title: string, parts: Part[]) {
    const existing = draft.existingSeriesId
      ? series.find((item) => item.id === draft.existingSeriesId)
      : undefined

    if (existing) {
      updateSeries((current) =>
        current.map((item) =>
          item.id === existing.id ? mergeSeries(item, draft, title, parts) : item
        )
      )
      setSelectedSeriesId(existing.id)
    } else {
      const created = createSeries(draft, title, parts)
      const tagIds = autoTagIdsForTitle(created.title, tags)
      const seriesToAdd = tagIds.length > 0 ? { ...created, tagIds } : created
      updateSeries((current) => [seriesToAdd, ...current])
      setSelectedSeriesId(created.id)
    }

    setAddOpen(false)
    setAddTargetId(null)
  }

  function deleteSeries(id: string) {
    // En lugar de eliminarla, se marca con una lápida: así el borrado llega a
    // los demás dispositivos y no vuelve a subirse desde su copia local.
    updateSeries((current) =>
      current.map((item) =>
        item.id === id ? { ...item, deletedAt: Date.now(), updatedAt: Date.now() } : item
      )
    )
    setSelectedSeriesId((current) => (current === id ? null : current))
    setPlayer((current) => (current?.seriesId === id ? null : current))
    setAddTargetId((current) => (current === id ? null : current))
    setAddOpen(false)
  }

  function handleAddParts(item: Series) {
    setSelectedSeriesId(item.id)
    setAddTargetId(item.id)
    setAddOpen(true)
  }

  async function handleRefreshSeries(item: Series): Promise<SeriesRefreshResult> {
    if (!apiKey) {
      throw new Error('Configura la clave de YouTube en Ajustes para buscar capítulos nuevos.')
    }

    const update = await discoverSeriesUpdates(item, apiKey, semanticEndpoint)
    const learnedFingerprint = !item.semanticFingerprint && Boolean(update.semanticFingerprint)
    // El país puede descubrirse aunque no haya capítulos nuevos: sin esto, la
    // actualización de una serie ya al día descartaba el resultado.
    const learnedOrigin =
      shouldRedetectOriginCountry(item.originCountry, item.originCountryManual) &&
      Boolean(update.originCountry && update.originCountry !== 'unknown')

    if (
      update.added.length === 0 &&
      !learnedFingerprint &&
      !learnedOrigin &&
      !update.titlesUpdated
    ) {
      return {
        added: 0,
        candidates: update.candidates,
        parts: update.parts,
        warnings: update.warnings,
        synced: false
      }
    }

    // La búsqueda puede durar hasta un minuto: se aplica el resultado sobre la
    // copia más reciente de la serie, no sobre la que había al pulsar.
    let nextSeries: Series[] = series
    updateSeries((current) => {
      nextSeries = current.map((existing) => {
        if (existing.id !== item.id || existing.deletedAt) return existing

        // Se conservan las partes añadidas o editadas durante la búsqueda, pero
        // no se reintroduce un vídeo quitado a mano de la serie.
        const parts = filterRemovedParts(
          mergeParts(existing.parts, update.parts),
          existing.removedParts
        )

        return {
          ...existing,
          channelId: existing.channelId ?? update.channelId,
          channelTitle:
            existing.channelTitle === YOUTUBE_CHANNEL_FALLBACK && update.channelTitle
              ? update.channelTitle
              : existing.channelTitle,
          channelUrl: existing.channelUrl ?? update.channelUrl,
          parts,
          originCountry: shouldRedetectOriginCountry(
            existing.originCountry,
            existing.originCountryManual
          )
            ? (update.originCountry ?? existing.originCountry)
            : existing.originCountry,
          // Si se han añadido capítulos, un «completada» que ya no cubre todas
          // las partes se descarta y el estado vuelve a deducirse del progreso.
          status:
            update.added.length > 0
              ? reconcileCompletedStatus(existing.status, existing.watched, parts)
              : existing.status,
          semanticFingerprint: update.semanticFingerprint ?? existing.semanticFingerprint,
          updatedAt: Date.now()
        }
      })
      return nextSeries
    })

    let synced = false
    if (drive.connected) {
      synced = await drive.syncNow(nextSeries)
    }

    return {
      added: update.added.length,
      candidates: update.candidates,
      // Se devuelven las partes realmente guardadas, incluidos los cambios
      // hechos mientras se buscaban capítulos.
      parts: nextSeries.find((existing) => existing.id === item.id)?.parts ?? update.parts,
      warnings: update.warnings,
      synced
    }
  }

  /** Guarda un candidato descartado para no volver a proponerlo. */
  function discardCandidate(item: Series, videoId: string) {
    updateSeries((current) =>
      current.map((existing) =>
        existing.id === item.id
          ? {
              ...existing,
              discardedCandidates: [
                ...new Set([...(existing.discardedCandidates ?? []), videoId])
              ],
              updatedAt: Date.now()
            }
          : existing
      )
    )
  }

  /**
   * Actualiza un lote reducido de favoritas. Cada serie revisada se marca
   * aunque no tenga novedades: esa marca es la que evita repetir la búsqueda en
   * las próximas 48 h. Se sincroniza una sola vez al terminar.
   */
  async function handleRefreshFavorites(): Promise<RefreshFavoritesResult> {
    if (favoritesRunningRef.current) {
      return {
        updatedIds: [],
        candidatesById: {},
        failed: 0,
        warnings: [],
        syncFailed: false,
        skipped: 0,
        remaining: 0
      }
    }

    favoritesRunningRef.current = true

    try {
      if (!apiKey) {
        throw new Error(
          'Configura la clave de YouTube en Ajustes para buscar capítulos nuevos.'
        )
      }

      const favorites = series.filter((item) => item.favorite && !item.deletedAt)
      if (favorites.length === 0) {
        return {
          updatedIds: [],
          candidatesById: {},
          failed: 0,
          warnings: [],
          syncFailed: false,
          skipped: 0,
          remaining: 0
        }
      }

      const { selected, skipped, remaining } = selectFavoritesForRefresh(favorites)
      if (selected.length === 0) {
        return {
          updatedIds: [],
          candidatesById: {},
          failed: 0,
          warnings: [],
          syncFailed: false,
          skipped,
          remaining: 0
        }
      }

      let next = series
      const markedById = new Map<string, Series>()
      const updatedIds: string[] = []
      const candidatesById: Record<string, ChapterCandidate[]> = {}
      const warnings = new Set<string>()
      let failed = 0
      let markedCount = 0
      let quotaReached = false

      for (const favorite of selected) {
        const current = next.find((item) => item.id === favorite.id) ?? favorite
        const refreshedAt = Date.now()

        try {
          const update = await discoverSeriesUpdates(current, apiKey, semanticEndpoint, {
            maxGlobalSearches: FAVORITES_MAX_GLOBAL_SEARCHES
          })

          for (const warning of update.warnings) warnings.add(warning)

          const hasNews = update.added.length > 0 || update.candidates.length > 0
          // Aunque no haya novedades, un fingerprint semántico aprendido en
          // esta búsqueda debe guardarse para no repetir el trabajo.
          const learnedFingerprint =
            !current.semanticFingerprint && Boolean(update.semanticFingerprint)
          // Lo mismo aplica al país: puede descubrirse aunque no haya capítulos
          // nuevos, así que esa búsqueda también debe persistirse.
          const learnedOrigin =
            shouldRedetectOriginCountry(current.originCountry, current.originCountryManual) &&
            Boolean(update.originCountry && update.originCountry !== 'unknown')
          const hasChanges =
            hasNews || learnedFingerprint || learnedOrigin || update.titlesUpdated
          const parts = hasChanges
            ? // Igual que en la búsqueda individual: no se reintroduce un vídeo
              // quitado a mano de la serie.
              filterRemovedParts(mergeParts(current.parts, update.parts), current.removedParts)
            : current.parts

          // Si la cuota se agotó, no se marca: la serie no ha podido buscarse
          // y debe poder reintentarse cuando la cuota se reinicie. En los demás
          // casos la marca se guarda siempre, aunque no haya cambios, para no
          // repetir la búsqueda en 48 h. `updatedAt` solo cambia si hay cambios
          // reales, para no alterar el orden de «Seguir viendo».
          const shouldMark = !update.quotaExceeded
          const merged: Series = {
            ...current,
            ...(hasChanges
              ? {
                  channelId: current.channelId ?? update.channelId,
                  channelTitle:
                    current.channelTitle === YOUTUBE_CHANNEL_FALLBACK && update.channelTitle
                      ? update.channelTitle
                      : current.channelTitle,
                  channelUrl: current.channelUrl ?? update.channelUrl,
                  parts,
                  originCountry: shouldRedetectOriginCountry(
                    current.originCountry,
                    current.originCountryManual
                  )
                    ? (update.originCountry ?? current.originCountry)
                    : current.originCountry,
                  status:
                    update.added.length > 0
                      ? reconcileCompletedStatus(current.status, current.watched, parts)
                      : current.status,
                  semanticFingerprint:
                    update.semanticFingerprint ?? current.semanticFingerprint,
                  updatedAt: Date.now()
                }
              : {}),
            ...(shouldMark ? { lastFavoritesRefreshAt: refreshedAt } : {})
          }

          if (hasChanges || shouldMark) {
            next = next.map((item) => (item.id === current.id ? merged : item))
            markedById.set(current.id, merged)
          }
          if (shouldMark) markedCount += 1

          if (hasNews) {
            updatedIds.push(current.id)
            candidatesById[current.id] = update.candidates
          }
          if (update.quotaExceeded) quotaReached = true
        } catch (caught) {
          failed += 1
          if (caught instanceof YouTubeError && caught.reason === 'quotaExceeded') {
            quotaReached = true
            warnings.add(
              'Cuota diaria de búsquedas de YouTube agotada; se reinicia a medianoche (hora del Pacífico).'
            )
          }
          // Un fallo no cuenta como búsqueda realizada: no se marca para poder
          // reintentarlo cuando el servicio vuelva a estar disponible.
        }

        if (quotaReached) break
      }

      let syncFailed = false

      if (markedById.size > 0) {
        // Se aplican solo las series revisadas sobre el estado más reciente,
        // no se reemplaza toda la lista con el snapshot inicial del lote.
        let nextSeries: Series[] = series
        updateSeries((current) => {
          nextSeries = current.map((item) => markedById.get(item.id) ?? item)
          return nextSeries
        })
        // Una sola sincronización al terminar, no una por cada serie.
        if (drive.connected) {
          syncFailed = !(await drive.syncNow(nextSeries))
        }
      }

      return {
        updatedIds,
        candidatesById,
        failed,
        warnings: [...warnings],
        syncFailed,
        skipped,
        // Si la cuota se agotó a mitad de lote, las series no marcadas (las que
        // no llegaron a buscarse o fallaron) siguen pendientes.
        remaining: remaining + (selected.length - markedCount)
      }
    } finally {
      favoritesRunningRef.current = false
    }
  }

  async function handleAddCandidate(
    item: Series,
    candidate: ChapterCandidate,
    options: { partNumber?: number; isFinal?: boolean }
  ): Promise<{ synced: boolean }> {
    if (item.parts.some((part) => part.videoId === candidate.videoId)) {
      return { synced: false }
    }

    const part = candidateToPart(candidate, options)

    // La confirmación del candidato comparte tiempo con otros cambios (vistos,
    // estado, partes añadidas…), así que se aplica sobre la copia más reciente
    // y no sobre la que había al pulsar «Añadir».
    let nextSeries: Series[] = series
    updateSeries((current) => {
      nextSeries = current.map((existing) => {
        if (existing.id !== item.id || existing.deletedAt) return existing
        // Si otra ruta ya añadió el capítulo, no se duplica ni se toca la serie.
        if (existing.parts.some((current) => current.videoId === part.videoId)) {
          return existing
        }

        const nextParts = sortParts([...existing.parts, part])

        return {
          ...existing,
          parts: nextParts,
          // Confirmar un candidato es una re-adición explícita: levanta la
          // lápida de la parte y la saca de los descartados.
          removedParts: clearRemovedParts(existing.removedParts, [part.videoId]),
          discardedCandidates: (existing.discardedCandidates ?? []).filter(
            (videoId) => videoId !== part.videoId
          ),
          status: reconcileCompletedStatus(existing.status, existing.watched, nextParts),
          keywordConfidence: learnKeywordConfidence(existing.keywordConfidence, [
            candidate.title,
            ...(candidate.descriptionTitle ? [candidate.descriptionTitle] : [])
          ]),
          updatedAt: Date.now()
        }
      })
      return nextSeries
    })

    let synced = false
    if (drive.connected) {
      synced = await drive.syncNow(nextSeries)
    }

    return { synced }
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
  }
}
