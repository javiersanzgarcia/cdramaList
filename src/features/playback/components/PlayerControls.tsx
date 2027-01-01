import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface PlayerControlsProps {
  complete: boolean
  progress: number
  watchedTotal: number
  total: number
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
  onMarkNext: () => void
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({
  complete,
  progress,
  watchedTotal,
  total,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onMarkNext
}) => {
  return (
    <>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <div
            className={`h-full rounded-full transition-all ${complete ? 'bg-success' : 'bg-brand'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="shrink-0 text-[11px] font-medium text-ink-subtle">
          {watchedTotal}/{total}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={!hasPrevious}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Icon.ChevronLeft className="size-4" />
          {t('playback.controls.previous')}
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-30"
        >
          {t('playback.controls.next')}
          <Icon.ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mt-2">
        <button
          type="button"
          onClick={onMarkNext}
          disabled={!hasNext}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/25 transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Icon.Check className="size-4" />
          {hasNext ? t('playback.controls.mark_and_next') : t('playback.controls.last_part')}
        </button>
      </div>
    </>
  )
}
