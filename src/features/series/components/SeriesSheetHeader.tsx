import type React from 'react'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

interface SeriesSheetHeaderProps {
  title: string
  complete: boolean
  onClose: () => void
}

export const SeriesSheetHeader: React.FC<SeriesSheetHeaderProps> = ({
  title,
  complete,
  onClose
}) => {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line/80 bg-surface/95 px-4 py-3 backdrop-blur-xl">
      <div className="min-w-0">
        {complete ? (
          <span
            role="img"
            aria-label={t('series.sheet_header.eyebrow_complete')}
            title={t('series.sheet_header.eyebrow_complete')}
            className="grid size-5 place-items-center rounded-full bg-success/20 text-success-soft"
          >
            <Icon.Check className="size-3.5" />
          </span>
        ) : (
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-bright">
            {t('series.sheet_header.eyebrow_default')}
          </p>
        )}
        <h2 id="series-sheet-title" className="break-words text-lg font-bold leading-snug">
          {title}
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={UI_LABELS.close}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-raised/80 text-ink-soft transition hover:text-ink-bright active:scale-90"
      >
        <Icon.X className="size-5" />
      </button>
    </div>
  )
}
