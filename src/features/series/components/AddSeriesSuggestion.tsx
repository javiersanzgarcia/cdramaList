import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface AddSeriesSuggestionProps {
  suggestedSeries: Series | null
  isAddMode: boolean
  targetSeries?: Series
  onAttach: () => void
  onCreateNew: () => void
}

export const AddSeriesSuggestion: React.FC<AddSeriesSuggestionProps> = ({
  suggestedSeries,
  isAddMode,
  targetSeries,
  onAttach,
  onCreateNew
}) => {
  if (!suggestedSeries) return null

  if (!isAddMode) {
    return (
      <div className="mt-4 rounded-2xl border border-warning/25 bg-warning/5 p-3">
        <div className="flex items-start gap-2">
          <Icon.Info className="mt-0.5 size-4 shrink-0 text-warning-soft" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-warning-softest">
              {t('series.add_suggestion.already_exists_title')}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-warning-softer/75">
              «{suggestedSeries.title}» ya existe ({suggestedSeries.parts.length}{' '}
              {suggestedSeries.parts.length === 1 ? 'parte' : 'partes'}). Elige una opción para
              continuar.
            </p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAttach}
            className="rounded-xl bg-success-strong px-3 py-2 text-xs font-semibold text-ink-bright transition hover:bg-success active:scale-[0.99]"
          >
            {t('series.add_suggestion.attach_existing')}
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="rounded-xl border border-line-strong px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-line-contrast hover:text-ink-bright active:scale-[0.99]"
          >
            {t('series.add_suggestion.create_new')}
          </button>
        </div>
      </div>
    )
  }

  if (!targetSeries) {
    return (
      <p className="mt-3 text-[11px] leading-relaxed text-ink-subtle">
        Has elegido añadir estas partes a «{suggestedSeries.title}».{' '}
        <button
          type="button"
          onClick={onCreateNew}
          className="font-semibold text-brand-soft transition hover:text-brand-softer"
        >
          {t('series.add_suggestion.create_new_inline')}
        </button>
      </p>
    )
  }

  return null
}
