import { partLabel } from '@/features/series/services/parts'
import { nextPartIndex, resumeSeconds, watchedCount } from '@/features/series/services/series'
import { formatDuration } from '@/utils/format'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface SeriesPlaybackBarProps {
  series: Series
  complete: boolean
  progress: number
  onPlay: (series: Series, index: number) => void
}

export const SeriesPlaybackBar: React.FC<SeriesPlaybackBarProps> = ({
  series,
  complete,
  progress,
  onPlay
}) => {
  const nextIndex = nextPartIndex(series)
  const nextPart = series.parts[nextIndex]
  const resume = formatDuration(resumeSeconds(series, nextIndex))
  const watched = watchedCount(series)
  const continueLabel = complete
    ? t('series.playback.restart')
    : nextPart && resume
      ? `Reanudar ${partLabel(nextPart, nextIndex)} en ${resume}`
      : watched === 0
        ? t('series.playback.start')
        : nextPart
          ? `Continuar en ${partLabel(nextPart, nextIndex)}`
          : t('series.playback.start')

  return (
    <>
      <button
        type="button"
        onClick={() => onPlay(series, nextIndex)}
        disabled={series.parts.length === 0}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/30 transition hover:bg-brand-bright active:scale-[0.99] disabled:opacity-40"
      >
        <Icon.Play className="size-4" />
        {continueLabel}
      </button>

      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <div
            className={`h-full rounded-full transition-all ${complete ? 'bg-success' : 'bg-brand'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="shrink-0 text-[11px] font-medium text-ink-subtle">{progress}%</span>
      </div>
    </>
  )
}
