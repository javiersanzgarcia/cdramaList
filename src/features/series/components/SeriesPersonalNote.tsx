import { useState } from 'react'

import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface SeriesPersonalNoteProps {
  series: Series
  onUpdateRating: (seriesId: string, rating: number | undefined) => void
  onUpdateNote: (seriesId: string, note: string) => void
}

const STARS = [1, 2, 3, 4, 5] as const

export const SeriesPersonalNote: React.FC<SeriesPersonalNoteProps> = ({
  series,
  onUpdateRating,
  onUpdateNote
}) => {
  const [draft, setDraft] = useState(series.note ?? '')
  const [previousNote, setPreviousNote] = useState(series.note ?? '')

  const currentNote = series.note ?? ''
  if (currentNote !== previousNote) {
    setPreviousNote(currentNote)
    if (draft !== currentNote) setDraft(currentNote)
  }

  function handleBlur() {
    if (draft.trim() === currentNote) return
    onUpdateNote(series.id, draft)
  }

  return (
    <div className="mt-4 rounded-2xl border border-line bg-canvas/60 p-3">
      <div className="flex items-center gap-2">
        <Icon.Star className="size-4 text-warning-soft" />
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {t('series.personal_note.title')}
        </h3>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
        {t('series.personal_note.description')}
      </p>

      <div className="mt-2 flex items-center gap-0.5">
        {STARS.map((value) => {
          const active = (series.rating ?? 0) >= value
          return (
            <button
              key={value}
              type="button"
              onClick={() =>
                onUpdateRating(series.id, series.rating === value ? undefined : value)
              }
              aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`}
              aria-pressed={active}
              className={`grid size-8 place-items-center rounded-lg transition active:scale-95 ${
                active ? 'text-warning-soft' : 'text-ink-faint hover:text-warning-soft/70'
              }`}
            >
              <Icon.Star
                className={`size-5 ${active ? 'fill-warning-soft text-warning-soft' : ''}`}
              />
            </button>
          )
        })}
        {series.rating ? (
          <span className="ml-2 text-[11px] text-ink-subtle">{series.rating}/5</span>
        ) : null}
      </div>

      <label className="mt-2 block">
        <span className="text-[11px] font-medium text-ink-muted">
          {t('series.personal_note.note_label')}
        </span>
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, 500))}
          onBlur={handleBlur}
          rows={2}
          maxLength={500}
          placeholder={t('series.personal_note.note_placeholder')}
          className="mt-1 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
        />
      </label>
    </div>
  )
}
