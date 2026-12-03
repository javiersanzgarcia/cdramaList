import { useState } from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import type { Series } from '@/features/series/types'

interface UseReviewQueueOptions {
  selectedSeriesId: string | null
  setSelectedSeriesId: (id: string | null) => void
  openSeries: (series: Series) => void
  deleteSeries: (id: string) => void
}

export function useReviewQueue({
  selectedSeriesId,
  setSelectedSeriesId,
  openSeries,
  deleteSeries
}: UseReviewQueueOptions) {
  // Series con novedades pendientes de revisar tras actualizar las favoritas.
  const [reviewQueue, setReviewQueue] = useState<string[]>([])
  const [reviewCandidates, setReviewCandidates] = useState<Record<string, ChapterCandidate[]>>(
    {}
  )
  // Serie que se está revisando ahora. Se conserva aunque ya haya salido de la
  // cola al revisar sus candidatos, para que «Revisar siguiente serie» siga
  // disponible hasta que el usuario decida pasar a la siguiente.
  const [reviewActiveId, setReviewActiveId] = useState<string | null>(null)

  // Una serie sale de la cola cuando ya no le quedan novedades pendientes: la
  // actualización no encontró cambios o se revisaron todos sus candidatos. Así
  // el botón flotante deja de contarla sin necesidad de recargar la página.
  function handleNewsHandled(id: string) {
    setReviewCandidates((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    setReviewQueue((current) => current.filter((item) => item !== id))
  }

  function openReviewSeries(id: string, candidates?: ChapterCandidate[]) {
    setReviewActiveId(id)
    setSelectedSeriesId(id)
    // Un lote puede añadir capítulos exactos sin dejar candidatos que validar.
    // Abrir esa ficha cuenta como revisión: así el contador no se queda
    // atascado con una serie en la que no hay nada que hacer.
    if (candidates && candidates.length === 0) handleNewsHandled(id)
  }

  // Al abrir una serie desde una tarjeta también se atiende su entrada en la
  // cola si no quedaban candidatos por revisar.
  function openSeriesFromUi(item: Series) {
    openSeries(item)
    if (reviewQueue.includes(item.id) && (reviewCandidates[item.id] ?? []).length === 0) {
      handleNewsHandled(item.id)
    }
  }

  function reviewNext() {
    const current = selectedSeriesId
    // La serie abierta puede haber salido ya de la cola al revisar todos sus
    // candidatos: en ese caso solo queda abrir la primera pendiente.
    const rest = current ? reviewQueue.filter((item) => item !== current) : reviewQueue
    setReviewQueue(rest)
    if (rest.length > 0) openReviewSeries(rest[0], reviewCandidates[rest[0]] ?? [])
  }

  function handleDeleteSeries(id: string) {
    const wasReviewActive = reviewActiveId === id || reviewQueue[0] === id
    const rest = reviewQueue.filter((item) => item !== id)

    setReviewQueue(rest)
    setReviewCandidates((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    deleteSeries(id)

    // Si se borra la serie que se estaba revisando, se abre la siguiente para
    // que la revisión no se quede atascada esperando a que se abra a mano.
    if (wasReviewActive) {
      if (rest.length > 0) openReviewSeries(rest[0], reviewCandidates[rest[0]] ?? [])
      else setReviewActiveId(null)
    }
  }

  // El botón «Revisar siguiente serie» aparece mientras la ficha abierta
  // pertenezca a la revisión en curso y queden otras series pendientes, aunque
  // la actual ya haya salido de la cola al revisar todos sus candidatos.
  const reviewRemaining =
    reviewActiveId === selectedSeriesId
      ? reviewQueue.filter((item) => item !== selectedSeriesId).length
      : 0

  return {
    reviewQueue,
    reviewCandidates,
    reviewActiveId,
    setReviewQueue,
    setReviewCandidates,
    setReviewActiveId,
    openReviewSeries,
    openSeriesFromUi,
    reviewNext,
    handleNewsHandled,
    handleDeleteSeries,
    reviewRemaining
  }
}
