import { formatDate, formatDuration } from '@/utils/format'
import { partLabel } from '@/features/series/services/parts'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { Part, Series } from '@/features/series/types'

interface SeriesPartRowProps {
  series: Series
  part: Part
  index: number
  total: number
  pending: boolean
  onPlay: (series: Series, index: number) => void
  onSetWatched: (seriesId: string, videoId: string, watched: boolean) => void
  onMovePart: (seriesId: string, fromIndex: number, toIndex: number) => void
  onRemove: (videoId: string) => void
}

export const SeriesPartRow: React.FC<SeriesPartRowProps> = ({
  series,
  part,
  index,
  total,
  pending,
  onPlay,
  onSetWatched,
  onMovePart,
  onRemove
}) => {
  const isWatched = series.watched.includes(part.videoId)
  const duration = formatDuration(part.durationSeconds)
  const published = formatDate(part.publishedAt)

  return (
    <li className="flex items-center gap-1.5 rounded-2xl border border-transparent transition hover:bg-canvas/50">
      <button
        type="button"
        onClick={() => onPlay(series, index)}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-lg bg-canvas">
          {part.thumbnail && (
            <img
              referrerPolicy="no-referrer"
              src={part.thumbnail}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
              className="size-full object-cover"
            />
          )}
          <span className="absolute inset-0 grid place-items-center bg-overlay/30 opacity-0 transition hover:opacity-100">
            <Icon.Play className="size-5 text-ink-bright" />
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold text-brand-soft">
            {partLabel(part, index)}
            {duration && <span className="font-normal text-ink-faint">· {duration}</span>}
            {published && <span className="font-normal text-ink-faint">· {published}</span>}
            {part.unavailable && (
              <span className="rounded-full bg-danger/15 px-1.5 py-0.5 text-[10px] font-semibold text-danger-soft">
                {t('series.parts.unavailable_badge')}
              </span>
            )}
          </span>
          <span
            className={`mt-0.5 block wrap-break-word text-xs leading-snug ${
              part.unavailable
                ? 'text-ink-subtle line-through decoration-line-strong'
                : 'text-ink-soft'
            }`}
          >
            {part.title}
          </span>
          {part.channelTitle && part.channelTitle !== series.channelTitle && (
            <span className="mt-0.5 flex items-start gap-1 text-[10px] leading-snug text-ink-faint">
              <Icon.Youtube className="mt-0.5 size-3 shrink-0" />
              <span className="wrap-break-word">{part.channelTitle}</span>
            </span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 flex-col">
        <button
          type="button"
          onClick={() => onMovePart(series.id, index, index - 1)}
          disabled={index === 0}
          aria-label={`Mover ${partLabel(part, index)} hacia arriba`}
          title={t('series.parts.move_up_title')}
          className="grid size-7 place-items-center rounded text-ink-subtle transition hover:bg-surface-raised hover:text-ink-bright disabled:cursor-not-allowed disabled:opacity-25"
        >
          <Icon.ChevronRight className="size-3.5 -rotate-90" />
        </button>
        <button
          type="button"
          onClick={() => onMovePart(series.id, index, index + 1)}
          disabled={index === total - 1}
          aria-label={`Mover ${partLabel(part, index)} hacia abajo`}
          title={t('series.parts.move_down_title')}
          className="grid size-7 place-items-center rounded text-ink-subtle transition hover:bg-surface-raised hover:text-ink-bright disabled:cursor-not-allowed disabled:opacity-25"
        >
          <Icon.ChevronRight className="size-3.5 rotate-90" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSetWatched(series.id, part.videoId, !isWatched)}
        aria-pressed={isWatched}
        aria-label={
          isWatched
            ? `Marcar ${partLabel(part, index)} como no vista`
            : `Marcar ${partLabel(part, index)} como vista`
        }
        className={`grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-90 ${
          isWatched
            ? 'border-success/30 bg-success/15 text-success-soft'
            : 'border-line-strong bg-surface text-ink-subtle hover:text-ink-soft'
        }`}
      >
        <Icon.Check className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => onRemove(part.videoId)}
        aria-label={`Quitar ${partLabel(part, index)} de la serie`}
        title={
          pending
            ? t('series.parts.remove_part_confirm_title')
            : t('series.parts.remove_part_title')
        }
        className={`mr-1.5 grid size-7 shrink-0 place-items-center rounded-full border transition active:scale-90 ${
          pending
            ? 'border-brand bg-brand text-ink-bright'
            : 'border-line bg-surface text-ink-subtle hover:border-brand/40 hover:text-brand-soft'
        }`}
      >
        <Icon.Trash className="size-3.5" />
      </button>
    </li>
  )
}
