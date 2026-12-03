import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  buildCandidateState,
  parseCandidateNumber,
  validateCandidateNumber
} from '@/features/discovery/services/candidates'
import { sortParts } from '@/features/series/services/parts'
import { findExistingSeries } from '@/features/series/services/series'
import type { ChapterCandidate } from '@/features/discovery/types'
import type { Part, Series, SeriesDraft } from '@/features/series/types'
import {
  candidateToPart,
  discoverPlaylist,
  discoverVideoSeries,
  fetchManualVideo
} from '@/features/discovery/services/youtubeDrafts'
import { parseYouTubeUrl, YouTubeError } from '@/features/discovery/services/youtube'
import type { CandidateMessage } from '@/features/series/components/AddSeriesPreview'

export type AddSeriesPhase = 'input' | 'loading' | 'preview' | 'error'

interface UseAddSeriesDraftOptions {
  apiKey: string
  series: Series[]
  targetSeries?: Series
  onSave: (draft: SeriesDraft, title: string, parts: Part[]) => void
}

export function useAddSeriesDraft({
  apiKey,
  series,
  targetSeries,
  onSave
}: UseAddSeriesDraftOptions) {
  const [url, setUrl] = useState('')
  const [phase, setPhase] = useState<AddSeriesPhase>('input')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<SeriesDraft | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [title, setTitle] = useState('')
  const [suggestedSeries, setSuggestedSeries] = useState<Series | null>(null)
  const [candidates, setCandidates] = useState<ChapterCandidate[]>([])
  const [candidateNumbers, setCandidateNumbers] = useState<Record<string, string>>({})
  const [candidateFinal, setCandidateFinal] = useState<Record<string, boolean>>({})
  const [candidateMessage, setCandidateMessage] = useState<CandidateMessage | null>(null)

  const existing = draft?.existingSeriesId
    ? series.find((item) => item.id === draft.existingSeriesId)
    : undefined
  // La serie destino manda cuando se llega desde su ficha. Si no, solo se
  // adjunta cuando el usuario lo elige en la tarjeta de sugerencia.
  const attachedSeries = targetSeries ?? existing
  const isAddMode = Boolean(attachedSeries)
  const existingVideoIds = useMemo(
    () => new Set((attachedSeries?.parts ?? []).map((part) => part.videoId)),
    [attachedSeries]
  )
  const newParts = draft
    ? draft.parts.filter((part) => !existingVideoIds.has(part.videoId))
    : []
  const allSelected = Boolean(
    newParts.length > 0 && newParts.every((part) => selected.has(part.videoId))
  )

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim()) setUrl(text.trim())
    } catch {
      // El navegador puede bloquear la lectura del portapapeles.
    }
  }

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = parseYouTubeUrl(url)
    if (!parsed) {
      setError('Pega un enlace válido de YouTube (vídeo, Short o lista de reproducción).')
      setPhase('error')
      return
    }

    setPhase('loading')
    setError('')

    try {
      let result: SeriesDraft

      if (parsed.videoId) {
        if (apiKey) {
          setMessage('Buscando el vídeo y los capítulos en el canal y en YouTube…')
          result = await discoverVideoSeries(parsed.videoId, apiKey)
        } else {
          setMessage('Leyendo los datos del vídeo…')
          result = await fetchManualVideo(parsed.videoId)
        }
      } else if (parsed.playlistId) {
        if (!apiKey) {
          throw new YouTubeError(
            'Para importar una lista de reproducción necesitas configurar la clave de YouTube en Ajustes.'
          )
        }
        setMessage('Importando la lista de reproducción…')
        result = await discoverPlaylist(parsed.playlistId, apiKey)
      } else {
        throw new YouTubeError('No se ha reconocido el enlace de YouTube.')
      }

      // Desde una serie concreta siempre se añade a ella. Desde la portada no
      // se adjunta nada en silencio: como mucho se ofrece la coincidencia.
      const match = targetSeries
      const suggestion = targetSeries ? undefined : findExistingSeries(series, result)
      const finalDraft = match ? { ...result, existingSeriesId: match.id } : result

      const matchIds = new Set((match?.parts ?? []).map((part) => part.videoId))
      const nextCandidates = (finalDraft.candidates ?? []).filter(
        (candidate) => !matchIds.has(candidate.videoId)
      )
      const candidateState = buildCandidateState(nextCandidates, [
        ...finalDraft.parts,
        ...(match?.parts ?? [])
      ])

      setDraft(finalDraft)
      setSelected(new Set(finalDraft.selectedIds.filter((videoId) => !matchIds.has(videoId))))
      setTitle(match ? match.title : finalDraft.title)
      setSuggestedSeries(suggestion ?? null)
      setCandidates(nextCandidates)
      setCandidateNumbers(candidateState.numbers)
      setCandidateFinal(candidateState.finals)
      setCandidateMessage(null)
      setPhase('preview')
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'No se pudo analizar el enlace. Inténtalo de nuevo.'
      )
      setPhase('error')
    }
  }

  function togglePart(videoId: string) {
    if (existingVideoIds.has(videoId)) return
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(videoId)) next.delete(videoId)
      else next.add(videoId)
      return next
    })
  }

  function toggleAll() {
    if (!draft) return
    setSelected(allSelected ? new Set() : new Set(newParts.map((part) => part.videoId)))
  }

  // Adjunta el borrador a la serie sugerida solo cuando el usuario lo pide.
  function attachSuggested() {
    if (!draft || !suggestedSeries) return

    const suggestionIds = new Set(suggestedSeries.parts.map((part) => part.videoId))
    const candidateState = buildCandidateState(candidates, [
      ...draft.parts,
      ...suggestedSeries.parts
    ])

    setDraft({ ...draft, existingSeriesId: suggestedSeries.id })
    setTitle(suggestedSeries.title)
    setSelected((current) => {
      const next = new Set(current)
      suggestionIds.forEach((videoId) => next.delete(videoId))
      return next
    })
    setCandidateNumbers(candidateState.numbers)
    setCandidateFinal(candidateState.finals)
  }

  // Vuelve al flujo de creación. Solo se ofrece cuando la coincidencia la
  // propuso la app, nunca cuando se llegó desde la ficha de una serie.
  function createNewFromSuggestion() {
    if (!draft || targetSeries) return

    const candidateState = buildCandidateState(candidates, draft.parts)
    setDraft({ ...draft, existingSeriesId: undefined })
    setTitle(draft.title)
    setSuggestedSeries(null)
    // Al desadjuntar, las partes que se habían excluido por estar en la serie
    // sugerida vuelven a estar seleccionables (y marcadas por defecto).
    if (suggestedSeries) {
      const suggestionIds = new Set(suggestedSeries.parts.map((part) => part.videoId))
      setSelected((current) => {
        const next = new Set(current)
        draft.parts.forEach((part) => {
          if (suggestionIds.has(part.videoId)) next.add(part.videoId)
        })
        return next
      })
    }
    setCandidateNumbers(candidateState.numbers)
    setCandidateFinal(candidateState.finals)
  }

  function discardCandidate(videoId: string) {
    setCandidates((current) => current.filter((candidate) => candidate.videoId !== videoId))
    setCandidateNumbers((current) => {
      const next = { ...current }
      delete next[videoId]
      return next
    })
    setCandidateFinal((current) => {
      const next = { ...current }
      delete next[videoId]
      return next
    })
  }

  function handleAddCandidate(candidate: ChapterCandidate) {
    if (!draft) return

    if (existingVideoIds.has(candidate.videoId)) {
      setCandidateMessage({
        kind: 'error',
        text: 'Esa parte ya está en la serie.'
      })
      return
    }

    const raw = candidateNumbers[candidate.videoId] ?? ''
    const numberError = validateCandidateNumber(
      raw,
      [...draft.parts, ...(attachedSeries?.parts ?? [])],
      candidateNumbers,
      candidate.videoId
    )

    if (numberError) {
      setCandidateMessage({ kind: 'error', text: numberError })
      return
    }

    const part = candidateToPart(candidate, {
      partNumber: parseCandidateNumber(raw),
      isFinal: candidateFinal[candidate.videoId] ?? candidate.isFinal
    })

    setDraft((current) =>
      current ? { ...current, parts: sortParts([...current.parts, part]) } : current
    )
    setSelected((current) => new Set([...current, candidate.videoId]))
    discardCandidate(candidate.videoId)
    setCandidateMessage({
      kind: 'ok',
      text: `«${candidate.title}» se añadirá al guardar la serie.`
    })
  }

  function handleSave() {
    if (!draft) return
    const parts = draft.parts.filter(
      (part) => selected.has(part.videoId) && !existingVideoIds.has(part.videoId)
    )
    if (parts.length === 0) return

    // En modo añadir el título siempre es el de la serie destino: no se puede
    // renombrar una serie existente desde este flujo.
    const finalTitle = attachedSeries ? attachedSeries.title : title.trim() || draft.title
    onSave(draft, finalTitle, parts)
  }

  function setCandidateNumber(videoId: string, value: string) {
    setCandidateNumbers((current) => ({ ...current, [videoId]: value }))
  }

  function toggleCandidateFinal(videoId: string) {
    setCandidateFinal((current) => ({
      ...current,
      [videoId]: !(
        current[videoId] ??
        candidates.find((candidate) => candidate.videoId === videoId)?.isFinal
      )
    }))
  }

  const sourceLabel =
    draft?.source === 'playlist'
      ? 'Lista de reproducción'
      : draft?.source === 'search'
        ? 'Canal y YouTube'
        : 'Modo manual'

  return {
    url,
    setUrl,
    phase,
    setPhase,
    message,
    error,
    draft,
    title,
    setTitle,
    suggestedSeries,
    candidates,
    candidateNumbers,
    candidateFinal,
    candidateMessage,
    selected,
    allSelected,
    attachedSeries,
    isAddMode,
    existingVideoIds,
    sourceLabel,
    handlePaste,
    handleAnalyze,
    togglePart,
    toggleAll,
    attachSuggested,
    createNewFromSuggestion,
    discardCandidate,
    handleAddCandidate,
    handleSave,
    setCandidateNumber,
    toggleCandidateFinal
  }
}

export type AddSeriesDraftController = ReturnType<typeof useAddSeriesDraft>
