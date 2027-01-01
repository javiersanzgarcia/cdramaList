import * as Icon from '@/components/Icons'
import { SeriesCard } from '@/features/library/components/SeriesCard'
import { t } from '@/i18n'

import type React from 'react'
import type { Series, SeriesSuggestion } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

interface SuggestionsSectionProps {
  suggestions: SeriesSuggestion[]
  tags: Tag[]
  open: boolean
  onToggle: () => void
  onOpen: (series: Series) => void
  onContinue: (series: Series) => void
  onToggleFavorite: (id: string) => void
}

export const SuggestionsSection: React.FC<SuggestionsSectionProps> = ({
  suggestions,
  tags,
  open,
  onToggle,
  onOpen,
  onContinue,
  onToggleFavorite
}) => {
  const tagNameById = new Map(tags.map((tag) => [tag.id, tag.name]))

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={
          open
            ? t('library.list.suggestions_collapse_aria')
            : t('library.list.suggestions_expand_aria')
        }
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div>
          <p className="text-sm font-semibold text-ink-strong">
            {t('library.list.suggestions_title')}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-subtle">
            {t('library.list.suggestions_description')}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
          {suggestions.length}
          <Icon.ChevronDown className={`size-3.5 transition ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {suggestions.map((suggestion) => {
            const reason = suggestion.reasonTagIds
              .map((id) => tagNameById.get(id))
              .filter(Boolean)
              .slice(0, 2)
              .join(', ')
            return (
              <div key={suggestion.series.id} className="min-w-0">
                <SeriesCard
                  series={suggestion.series}
                  tags={tags}
                  onOpen={onOpen}
                  onContinue={onContinue}
                  onToggleFavorite={onToggleFavorite}
                />
                {reason && (
                  <p className="mt-1 truncate px-1 text-[10px] text-ink-faint">Por {reason}</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
