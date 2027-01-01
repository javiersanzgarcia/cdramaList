import { t } from '@/i18n'

import type React from 'react'
import type { Part } from '@/features/series/types'

interface SeriesPartsBulkOrderProps {
  parts: Part[]
  order: Record<string, string>
  onOrderChange: (videoId: string, value: string) => void
  onCancel: () => void
  onApply: () => void
}

export const SeriesPartsBulkOrder: React.FC<SeriesPartsBulkOrderProps> = ({
  parts,
  order,
  onOrderChange,
  onCancel,
  onApply
}) => (
  <div className="mt-3 rounded-2xl border border-line bg-canvas/70 p-3">
    <p className="text-xs font-semibold text-ink-strong">{t('series.parts.reorder_title')}</p>
    <p className="mt-1 text-[11px] text-ink-muted">{t('series.parts.reorder_help')}</p>
    <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
      {parts.map((part, index) => (
        <label key={part.videoId} className="flex items-center gap-2 text-[11px] text-ink-soft">
          <input
            type="number"
            min="1"
            max={parts.length}
            value={order[part.videoId] ?? index + 1}
            onChange={(event) => onOrderChange(part.videoId, event.target.value)}
            className="w-14 rounded-lg border border-line bg-surface px-2 py-1 text-center text-ink"
          />
          <span className="truncate">{part.title}</span>
        </label>
      ))}
    </div>
    <div className="mt-3 flex gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-muted"
      >
        {t('series.add_loading.cancel')}
      </button>
      <button
        type="button"
        onClick={onApply}
        className="flex-1 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-ink-bright"
      >
        {t('series.parts.reorder_apply')}
      </button>
    </div>
  </div>
)
