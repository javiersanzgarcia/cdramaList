import { CANDIDATES_PER_PAGE } from '@/features/discovery/services/constants'
import { t } from '@/i18n'

import type React from 'react'

interface CandidateListControlsProps {
  total: number
  visibleCount: number
  onlyThisChannel: boolean
  onToggleOnlyThisChannel: () => void
  onLoadMore: () => void
}

export const CandidateListControls: React.FC<CandidateListControlsProps> = ({
  total,
  visibleCount,
  onlyThisChannel,
  onToggleOnlyThisChannel,
  onLoadMore
}) => {
  const remaining = total - visibleCount

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={onlyThisChannel}
        onClick={onToggleOnlyThisChannel}
        className={`rounded-2xl border px-2.5 py-1 text-[11px] font-medium transition ${
          onlyThisChannel
            ? 'border-warning/40 bg-warning/15 text-warning-softest'
            : 'border-line bg-canvas/60 text-ink-soft hover:border-line-strong'
        }`}
      >
        {t('discovery.candidates.filter_only_channel')}
      </button>
      {remaining > 0 && (
        <button
          type="button"
          onClick={onLoadMore}
          className="rounded-2xl border border-line bg-canvas/60 px-2.5 py-1 text-[11px] font-medium text-ink-soft transition hover:border-line-strong active:scale-[0.99]"
        >
          {t('discovery.candidates.load_more', {
            count: Math.min(remaining, CANDIDATES_PER_PAGE)
          })}
        </button>
      )}
    </div>
  )
}
