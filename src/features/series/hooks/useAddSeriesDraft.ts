import { useMemo, useState } from 'react'

import {
  buildCandidateState,
  parseCandidateNumber,
  validateCandidateNumber
} from '@/features/discovery/services/candidates'
import { sortParts } from '@/features/series/services/parts'
import { findExistingSeries } from '@/features/series/services/series'
import {
  candidateToPart,
  discoverChannel,
  discoverPlaylist,
  discoverVideoSeries,
  fetchManualVideo
} from '@/features/discovery/services/youtubeDrafts'
import { parseYouTubeUrl, YouTubeError } from '@/features/discovery/services/youtube'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { t } from '@/i18n'

import type { Dispatch, FormEvent, SetStateAction } from 'react'
import type { ChapterCandidate } from '@/features/discovery/types'
import type { CandidateMessage, Part, Series, SeriesDraft } from '@/features/series/types'

type AddSeriesPhase = 'input' | 'loading' | 'preview' | 'error'

interface UseAddSeriesDraftOptions {
  series: Series[]
  targetSeries?: Series
  onSave: (draft: SeriesDraft, title: string, parts: Part[]) => void
}

interface UseAddSeriesDraftResult {
  url: string
  setUrl: Dispatch<SetStateAction<string>>
  phase: AddSeriesPhase
  setPhase: Dispatch<SetStateAction<AddSeriesPhase>>
  message: string
  error: string
  draft: SeriesDraft | null
  title: string
  setTitle: Dispatch<SetStateAction<string>>
  suggestedSeries: Series | null
  candidates: ChapterCandidate[]
  candidateNumbers: Record<string, string>
  candidateFinal: Record<string, boolean>
  candidateMessage: CandidateMessage | null
  selected: Set<string>
  allSelected: boolean
  attachedSeries: Series | undefined
  isAddMode: boolean
  existingVideoIds: Set<string>
  sourceLabel: string
  handlePaste: () => Promise<void>
  handleAnalyze: (event: FormEvent<HTMLFormElement>) => Promise<void>
  togglePart: (videoId: string) => void
  toggleAll: () => void
  attachSuggested: () => void
  createNewFromSuggestion: () => void
  discardCandidate: (videoId: string) => void
  handleAddCandidate: (candidate: ChapterCandidate) => void
  handleSave: () => void
  setCandidateNumber: (videoId: string, value: string) => void
  toggleCandidateFinal: (videoId: string) => void
}

export function useAddSeriesDraft({
  series,
  targetSeries,
  onSave
}: UseAddSeriesDraftOptions): UseAddSeriesDraftResult {
  const { apiKey, youtubeConfigured } = useYouTubeConfiguration()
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
    } catch (error) {
      console.warn('[cdramalist]', error)
    }
  }

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = parseYouTubeUrl(url)
    if (!parsed) {
      setError(t('series.add_draft.invalid_url_error'))
      setPhase('error')
      return
    }

    setPhase('loading')
    setError('')

    try {
      let result: SeriesDraft

      if (parsed.videoId) {
        if (youtubeConfigured) {
          setMessage(t('series.add_draft.loading_video_with_api'))
          result = await discoverVideoSeries(parsed.videoId, apiKey)
        } else {
          setMessage(t('series.add_draft.loading_video_manual'))
          result = await fetchManualVideo(parsed.videoId)
        }
      } else if (parsed.playlistId) {
        if (!youtubeConfigured) {
          throw new YouTubeError(t('series.add_draft.playlist_requires_key'))
        }
        setMessage(t('series.add_draft.loading_playlist'))
        result = await discoverPlaylist(parsed.playlistId, apiKey)
      } else if (parsed.channelId || parsed.channelHandle || parsed.channelUser) {
        if (!youtubeConfigured) {
          throw new YouTubeError(t('series.add_draft.channel_requires_key'))
        }
        setMessage(t('series.add_draft.loading_channel'))
        result = await discoverChannel(parsed, apiKey)
      } else {
        throw new YouTubeError(t('series.add_draft.unrecognized_link'))
      }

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
        caught instanceof Error ? caught.message : t('series.add_draft.analyze_fallback_error')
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

  function attachSuggested() {
    if (!draft || !suggestedSeries) return

    const suggestionIds = new Set(suggestedSeries.parts.map((part) => part.videoId))
    const candidateState = buildCandidateState(candidates, [
      ...draft.parts,
      ...suggestedSeries.parts
    ])

    setDraft({ ...draft, existingSeriesId: suggestedSeries.id, allowDuplicate: false })
    setTitle(suggestedSeries.title)
    setSuggestedSeries(null)
    setSelected((current) => {
      const next = new Set(current)
      suggestionIds.forEach((videoId) => next.delete(videoId))
      return next
    })
    setCandidateNumbers(candidateState.numbers)
    setCandidateFinal(candidateState.finals)
  }

  function createNewFromSuggestion() {
    if (!draft || targetSeries) return

    const confirmed = window.confirm(
      t('series.add_draft.duplicate_confirm', {
        title: suggestedSeries?.title ?? draft.title
      })
    )
    if (!confirmed) return

    const candidateState = buildCandidateState(candidates, draft.parts)
    setDraft({ ...draft, existingSeriesId: undefined, allowDuplicate: true })
    setTitle(draft.title)
    setSuggestedSeries(null)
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
        text: t('series.add_draft.candidate_already_in_series')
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
      text: t('series.add_draft.candidate_added_pending_save', { title: candidate.title })
    })
  }

  function handleSave() {
    if (!draft || suggestedSeries) return
    const parts = draft.parts.filter(
      (part) => selected.has(part.videoId) && !existingVideoIds.has(part.videoId)
    )
    if (parts.length === 0) return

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
      ? t('series.add_draft.source_playlist')
      : draft?.source === 'search'
        ? t('series.add_draft.source_search')
        : t('series.add_draft.source_manual')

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
