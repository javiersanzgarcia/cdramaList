import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'

interface AddSeriesHeaderProps {
  isAddMode: boolean
  onClose: () => void
}

export const AddSeriesHeader: React.FC<AddSeriesHeaderProps> = ({ isAddMode, onClose }) => {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line/80 bg-surface/95 px-4 py-3 backdrop-blur-xl">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-bright">
          {isAddMode
            ? t('series.add_header.eyebrow_add')
            : t('series.add_header.eyebrow_create')}
        </p>
        <h2 id="add-series-title" className="truncate text-lg font-bold">
          {isAddMode ? t('series.add_header.title_add') : t('series.add_header.title_create')}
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
