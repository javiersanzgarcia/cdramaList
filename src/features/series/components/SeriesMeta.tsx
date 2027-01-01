import { ORIGIN_COUNTRY_OPTIONS } from '@/features/series/services/origin'
import { statusMeta, statusOrder } from '@/features/series/services/status'
import { TagPicker } from '@/features/tags/components/TagPicker'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type {
  Series,
  SeriesChannel,
  SeriesOriginCountry,
  SeriesStatus
} from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

interface SeriesMetaProps {
  series: Series
  channels: SeriesChannel[]
  publishedLabel?: string
  status: SeriesStatus
  pendingStatus: SeriesStatus | null
  total: number
  complete: boolean
  tags: Tag[]
  onUpdateOriginCountry: (seriesId: string, originCountry: SeriesOriginCountry) => void
  onSetStatus: (status: SeriesStatus) => void
  onToggleTag: (seriesId: string, tagId: string) => void
  onCreateTag: (name: string) => string | null
}

export const SeriesMeta: React.FC<SeriesMetaProps> = ({
  series,
  channels,
  publishedLabel,
  status,
  pendingStatus,
  total,
  complete,
  tags,
  onUpdateOriginCountry,
  onSetStatus,
  onToggleTag,
  onCreateTag
}) => {
  return (
    <>
      {channels.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
            {channels.length === 1
              ? t('series.meta.channel_label_one')
              : t('series.meta.channel_label_other')}
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {channels.map((channel) => (
              <li
                key={channel.channelId ?? channel.channelUrl ?? channel.channelTitle}
                className="flex items-start gap-2 text-xs text-ink-subtle"
              >
                <Icon.Youtube className="mt-0.5 size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  {channel.channelUrl ? (
                    <a
                      href={channel.channelUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex max-w-full items-start gap-1 font-medium text-ink-muted transition hover:text-ink-bright"
                    >
                      <span className="break-words">{channel.channelTitle}</span>
                      <Icon.ExternalLink className="mt-0.5 size-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="break-words font-medium text-ink-muted">
                      {channel.channelTitle}
                    </span>
                  )}
                  <span className="block text-[10px] text-ink-faint">
                    {channel.parts} {channel.parts === 1 ? 'capítulo' : 'capítulos'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {publishedLabel && (
        <p className="mt-1.5 text-[11px] text-ink-subtle">Publicada el {publishedLabel}</p>
      )}

      <div className="mt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
          {t('series.meta.origin_country_label')}
        </p>
        <div className="mt-2">
          <select
            value={series.originCountry ?? 'unknown'}
            onChange={(event) =>
              onUpdateOriginCountry(series.id, event.target.value as SeriesOriginCountry)
            }
            aria-label={t('series.meta.origin_country_aria')}
            className="w-full rounded-2xl border border-line bg-canvas/60 px-3 py-2.5 text-sm text-ink-bright outline-none transition focus:border-brand/60"
          >
            {ORIGIN_COUNTRY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
          {t('series.meta.status_label')}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {statusOrder.map((option) => {
            const active = option === status
            const pending = option === pendingStatus

            return (
              <button
                key={option}
                type="button"
                onClick={() => onSetStatus(option)}
                aria-pressed={active}
                className={`rounded-2xl border px-2 py-2 text-xs font-semibold transition active:scale-[0.98] ${
                  pending
                    ? 'border-warning/60 bg-warning/10 text-warning-softest'
                    : active
                      ? `border-transparent ${statusMeta[option].badge}`
                      : 'border-line text-ink-muted hover:border-line-strong hover:text-ink-bright'
                }`}
              >
                {statusMeta[option].label}
              </button>
            )
          })}
        </div>
        {pendingStatus && complete && (
          <p className="mt-2 rounded-2xl border border-warning/20 bg-warning/5 px-3 py-2 text-[11px] leading-relaxed text-warning-softer/80">
            Marcar como «{statusMeta[pendingStatus].label}» borra el progreso de las {total}{' '}
            partes vistas. Pulsa otra vez para confirmar.
          </p>
        )}
      </div>

      <TagPicker series={series} tags={tags} onToggle={onToggleTag} onCreate={onCreateTag} />
    </>
  )
}
