import type React from 'react'
import type { Series } from '@/features/series/types'
import * as Icon from '@/shared/components/Icons'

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
              Puede que esta serie ya exista
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-warning-softer/75">
              «{suggestedSeries.title}» ya tiene {suggestedSeries.parts.length}{' '}
              {suggestedSeries.parts.length === 1 ? 'parte' : 'partes'}. ¿Añadimos estas partes
              a esa serie o creamos una nueva?
            </p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAttach}
            className="rounded-xl bg-success-strong px-3 py-2 text-xs font-semibold text-ink-bright transition hover:bg-success active:scale-[0.99]"
          >
            Añadir a la existente
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="rounded-xl border border-line-strong px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-line-contrast hover:text-ink-bright active:scale-[0.99]"
          >
            Crear serie nueva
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
          Crear una serie nueva
        </button>
      </p>
    )
  }

  return null
}
