import { partLabel } from '@/features/series/services/parts'
import { formatDuration } from '@/utils/format'
import * as Icon from '@/components/Icons'

import type React from 'react'
import type { Series } from '@/features/series/types'

interface PlayerPartsListProps {
  series: Series
  currentIndex: number
  onGoTo: (index: number) => void
}

export const PlayerPartsList: React.FC<PlayerPartsListProps> = ({
  series,
  currentIndex,
  onGoTo
}) => {
  return (
    <ul className="mt-2 space-y-1">
      {series.parts.map((item, itemIndex) => {
        const isWatched = series.watched.includes(item.videoId)
        const isCurrent = itemIndex === currentIndex
        const itemDuration = formatDuration(item.durationSeconds)

        return (
          <li key={item.videoId}>
            <button
              type="button"
              onClick={() => onGoTo(itemIndex)}
              aria-current={isCurrent ? 'true' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-2xl border p-2 text-left transition active:scale-[0.995] ${
                isCurrent
                  ? 'border-brand/40 bg-brand/10'
                  : 'border-transparent hover:bg-surface/70'
              }`}
            >
              <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                {item.thumbnail && (
                  <img
                    referrerPolicy="no-referrer"
                    src={item.thumbnail}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                    className="size-full object-cover"
                  />
                )}
                {isCurrent && (
                  <span className="absolute inset-0 grid place-items-center bg-overlay/55">
                    <Icon.Play className="size-5 text-ink-bright" />
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-soft">
                  {partLabel(item, itemIndex)}
                  {itemDuration && (
                    <span className="font-normal text-ink-faint">· {itemDuration}</span>
                  )}
                </span>
                <span className="mt-0.5 block break-words text-xs leading-snug text-ink-soft">
                  {item.title}
                </span>
              </span>

              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full ${
                  isWatched
                    ? 'bg-success/15 text-success-soft'
                    : 'bg-surface-raised/70 text-ink-faint'
                }`}
                aria-hidden="true"
              >
                <Icon.Check className="size-3.5" />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
