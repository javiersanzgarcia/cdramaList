import { memo } from 'react'
import {
  isSeriesComplete,
  progressPercent,
  progressLabel
} from '@/features/series/services/series'
import { resolveSeriesTags } from '@/features/tags/services/tags'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import { TagChips } from '@/features/tags/components/TagChips'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

const gradients = [
  'from-cover-rose via-cover-red to-cover-orange',
  'from-cover-indigo via-cover-purple to-cover-fuchsia',
  'from-cover-amber via-cover-orange-strong to-cover-rose',
  'from-cover-sky via-cover-cyan to-cover-emerald',
  'from-cover-violet via-cover-purple-deep to-cover-indigo',
  'from-cover-fuchsia via-cover-pink to-cover-rose'
]

function gradientFor(id: string) {
  let hash = 0
  for (const character of id) {
    hash = (hash * 31 + character.charCodeAt(0)) | 0
  }
  return gradients[Math.abs(hash) % gradients.length]
}

interface SeriesCardProps {
  series: Series
  tags?: Tag[]
  onOpen: (series: Series) => void
  onContinue: (series: Series) => void
  onToggleFavorite: (id: string) => void
}

export const SeriesCard = memo(function SeriesCard({
  series,
  tags = [],
  onOpen,
  onContinue,
  onToggleFavorite
}: SeriesCardProps) {
  const complete = isSeriesComplete(series)
  const progress = progressPercent(series)
  const total = series.parts.length
  const seriesTags = resolveSeriesTags(series, tags)
  const nextIndex = series.parts.findIndex((part) => !series.watched.includes(part.videoId))

  return (
    <article className="relative">
      <button
        type="button"
        onClick={() => onOpen(series)}
        className="block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        <div
          className={`relative aspect-video overflow-hidden rounded-2xl bg-linear-to-br ${gradientFor(series.id)} shadow-lg shadow-overlay/40`}
        >
          {series.thumbnail && (
            <img
              referrerPolicy="no-referrer"
              src={series.thumbnail}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-overlay/85 via-overlay/10 to-transparent" />

          {complete ? (
            <span
              role="img"
              aria-label={t('library.series_card.completed_badge')}
              title={t('library.series_card.completed_badge')}
              className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-success/20 text-success-soft backdrop-blur"
            >
              <Icon.Check className="size-4" />
            </span>
          ) : (
            <span className="absolute left-2 top-2 rounded-full bg-overlay/55 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-bright backdrop-blur">
              {`${progressLabel(series)} partes`}
            </span>
          )}

          <div className="absolute inset-x-2.5 bottom-2.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-paper/25">
              <div
                className={`h-full rounded-full transition-all ${complete ? 'bg-success' : 'bg-brand-bright'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-[10px] font-medium text-ink-bright/75">
              {complete
                ? `${total} ${total === 1 ? 'parte' : 'partes'}`
                : progress === 0
                  ? `${total} ${total === 1 ? 'parte' : 'partes'} por ver`
                  : `${progressLabel(series)} vistas`}
            </p>
          </div>
        </div>

        <div className="mt-2 px-0.5">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
            {series.title}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle">
            {series.superFavorite && (
              <span className="flex shrink-0 items-center text-warning-soft">
                <Icon.Star className="size-3" />
                <span className="sr-only">{t('library.series_card.superfavorite_sr')}</span>
              </span>
            )}
            <span className="line-clamp-1">{series.channelTitle}</span>
          </p>
        </div>
      </button>

      {nextIndex >= 0 && (
        <button
          type="button"
          onClick={() => onContinue(series)}
          aria-label={`Continuar ${series.title}`}
          className="absolute inset-x-0 top-0 z-10 grid aspect-video place-items-center pb-8"
        >
          <span className="grid size-9 place-items-center rounded-full border-2 border-white/90 bg-transparent text-white shadow-sm backdrop-blur-sm transition active:scale-90">
            <Icon.Play className="size-4" />
          </span>
        </button>
      )}

      <TagChips tags={seriesTags} max={2} className="mt-1.5 px-0.5" />

      <button
        type="button"
        onClick={() => onToggleFavorite(series.id)}
        aria-label={
          series.favorite
            ? `Quitar ${series.title} de favoritas`
            : `Añadir ${series.title} a favoritas`
        }
        aria-pressed={series.favorite}
        className={`absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-full backdrop-blur transition active:scale-90 ${
          series.favorite
            ? 'bg-brand text-ink-bright'
            : 'bg-overlay/45 text-ink-bright/80 hover:text-ink-bright'
        }`}
      >
        <Icon.Heart filled={series.favorite} className="size-4" />
      </button>
    </article>
  )
})
