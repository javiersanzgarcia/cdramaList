import { useState } from 'react'

import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { FormEvent } from 'react'
import type { Series } from '@/features/series/types'

interface SeriesTitleEditorProps {
  series: Series
  onUpdateTitle: (seriesId: string, title: string) => void
}

function normalizeTitle(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

export const SeriesTitleEditor: React.FC<SeriesTitleEditorProps> = ({
  series,
  onUpdateTitle
}) => {
  const [titleDraft, setTitleDraft] = useState(series.title)
  const [previousTitle, setPreviousTitle] = useState(series.title)
  const [message, setMessage] = useState<string | null>(null)

  if (series.title !== previousTitle) {
    setPreviousTitle(series.title)
    if (normalizeTitle(titleDraft) !== series.title) {
      setTitleDraft(series.title)
    }
  }

  const normalized = normalizeTitle(titleDraft)
  const changed = normalized.length >= 2 && normalized !== series.title

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (normalized.length < 2) {
      setMessage(t('series.title_editor.min_length_error'))
      return
    }

    if (!changed) return

    onUpdateTitle(series.id, normalized)
    setMessage(t('series.title_editor.updated_message'))
  }

  return (
    <div className="mt-4 rounded-2xl border border-line bg-canvas/60 p-3">
      <div className="flex items-center gap-2">
        <Icon.Pencil className="size-4 text-brand-soft" />
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {t('series.title_editor.section_title')}
        </h3>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
        {t('series.title_editor.description')}
      </p>

      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          id="series-title-input"
          name="series-title"
          value={titleDraft}
          onChange={(event) => {
            setTitleDraft(event.target.value)
            setMessage(null)
          }}
          aria-label={t('series.add_preview.title_label')}
          autoComplete="off"
          maxLength={120}
          className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
        />
        <button
          type="submit"
          disabled={!changed}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-surface-raised px-3 py-2 text-[11px] font-semibold text-ink-strong transition hover:bg-surface-strong active:scale-95 disabled:opacity-40"
        >
          <Icon.Check className="size-3.5" />
          {t('series.title_editor.save')}
        </button>
      </form>

      {message && <p className="mt-1.5 text-[11px] text-warning-softer/80">{message}</p>}
    </div>
  )
}
