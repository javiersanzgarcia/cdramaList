import type React from 'react'
import { useState } from 'react'
import { formatDate, formatDuration } from '@/utils/format'
import { partLabel } from '@/features/series/services/parts'
import type { Series } from '@/features/series/types'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

interface SeriesPartsListProps {
  series: Series
  onPlay: (series: Series, index: number) => void
  onSetWatched: (seriesId: string, videoId: string, watched: boolean) => void
  onMovePart: (seriesId: string, fromIndex: number, toIndex: number) => void
  onReorderPartsBulk: (seriesId: string, orderedIds: string[]) => void
  onRemovePart: (seriesId: string, videoId: string) => void
  onRemoveUnavailableParts: (seriesId: string) => void
  onCheckAvailability: (
    series: Series
  ) => Promise<{ checked: number; removed: number; deleted: boolean }>
  onAddParts: (series: Series) => void
}

export const SeriesPartsList: React.FC<SeriesPartsListProps> = ({
  series,
  onPlay,
  onSetWatched,
  onMovePart,
  onReorderPartsBulk,
  onRemovePart,
  onRemoveUnavailableParts,
  onCheckAvailability,
  onAddParts
}) => {
  const [pendingVideoId, setPendingVideoId] = useState<string | null>(null)
  const [confirmingBulk, setConfirmingBulk] = useState(false)
  const [checkingAvailability, setCheckingAvailability] = useState(false)
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null)
  const [bulkOrderOpen, setBulkOrderOpen] = useState(false)
  const [bulkOrder, setBulkOrder] = useState<Record<string, string>>({})
  const total = series.parts.length
  const pendingIndex = series.parts.findIndex((part) => part.videoId === pendingVideoId)
  const pendingPart = pendingIndex >= 0 ? series.parts[pendingIndex] : undefined
  const unavailableCount = series.parts.filter((part) => part.unavailable).length

  function handleRemove(videoId: string) {
    if (pendingVideoId !== videoId) {
      setPendingVideoId(videoId)
      return
    }

    setPendingVideoId(null)
    onRemovePart(series.id, videoId)
  }

  function handleRemoveUnavailable() {
    if (!confirmingBulk) {
      setConfirmingBulk(true)
      return
    }

    setConfirmingBulk(false)
    onRemoveUnavailableParts(series.id)
  }

  async function handleCheckAvailability() {
    if (checkingAvailability) return
    setCheckingAvailability(true)
    setAvailabilityMessage(null)
    try {
      const result = await onCheckAvailability(series)
      if (result.deleted) return
      if (result.removed > 0) {
        setAvailabilityMessage(
          result.removed === 1
            ? t('series.parts.availability_removed_one')
            : `Se quitaron ${result.removed} partes no disponibles.`
        )
      } else {
        setAvailabilityMessage(t('series.parts.availability_none'))
      }
    } catch (error) {
      console.warn('[cdramalist]', error)
      setAvailabilityMessage(t('series.parts.availability_error'))
    } finally {
      setCheckingAvailability(false)
    }
  }

  function openBulkOrder() {
    setBulkOrder(
      Object.fromEntries(series.parts.map((part, index) => [part.videoId, String(index + 1)]))
    )
    setBulkOrderOpen(true)
  }

  function applyBulkOrder() {
    const orderedIds = series.parts
      .map((part) => ({ videoId: part.videoId, position: Number(bulkOrder[part.videoId]) }))
      .filter(({ position }) => Number.isInteger(position) && position > 0)
      .sort((a, b) => a.position - b.position)
      .map(({ videoId }) => videoId)
    onReorderPartsBulk(series.id, orderedIds)
    setBulkOrderOpen(false)
  }

  return (
    <>
      <div className="mt-4 space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
          {t('series.parts.title')}
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {total > 0 && (
            <button
              type="button"
              onClick={() => void handleCheckAvailability()}
              disabled={checkingAvailability}
              className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft transition hover:bg-surface-strong hover:text-ink-bright active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon.RefreshCw
                className={`size-3.5 ${checkingAvailability ? 'animate-spin' : ''}`}
              />
              {checkingAvailability
                ? t('series.parts.checking_availability')
                : t('series.parts.check_availability')}
            </button>
          )}
          {total > 1 && (
            <button
              type="button"
              onClick={openBulkOrder}
              className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft"
            >
              <Icon.Pencil className="size-3.5" />
              {t('series.parts.reorder')}
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddParts(series)}
            className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft transition hover:bg-surface-strong hover:text-ink-bright active:scale-95"
          >
            <Icon.Plus className="size-3.5" />
            {t('series.add_header.eyebrow_add')}
          </button>
        </div>
      </div>

      {availabilityMessage && (
        <p className="mt-2 rounded-2xl border border-line bg-canvas/70 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
          {availabilityMessage}
        </p>
      )}

      {bulkOrderOpen && (
        <div className="mt-3 rounded-2xl border border-line bg-canvas/70 p-3">
          <p className="text-xs font-semibold text-ink-strong">
            {t('series.parts.reorder_title')}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">{t('series.parts.reorder_help')}</p>
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
            {series.parts.map((part, index) => (
              <label
                key={part.videoId}
                className="flex items-center gap-2 text-[11px] text-ink-soft"
              >
                <input
                  type="number"
                  min="1"
                  max={series.parts.length}
                  value={bulkOrder[part.videoId] ?? index + 1}
                  onChange={(event) =>
                    setBulkOrder((current) => ({
                      ...current,
                      [part.videoId]: event.target.value
                    }))
                  }
                  className="w-14 rounded-lg border border-line bg-surface px-2 py-1 text-center text-ink"
                />
                <span className="truncate">{part.title}</span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setBulkOrderOpen(false)}
              className="flex-1 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-muted"
            >
              {t('series.add_loading.cancel')}
            </button>
            <button
              type="button"
              onClick={applyBulkOrder}
              className="flex-1 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-ink-bright"
            >
              {t('series.parts.reorder_apply')}
            </button>
          </div>
        </div>
      )}

      {total > 0 ? (
        <>
          {unavailableCount > 0 && (
            <div className="mt-2 rounded-2xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-[11px] leading-relaxed text-danger-soft">
              <p>
                {t('series.parts.unavailable_notice', {
                  message:
                    unavailableCount === 1
                      ? t('series.parts.unavailable_notice_one')
                      : t('series.parts.unavailable_notice_other', { count: unavailableCount })
                })}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRemoveUnavailable}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                    confirmingBulk
                      ? 'bg-danger text-ink-bright'
                      : 'bg-danger/15 text-danger-soft hover:bg-danger/25'
                  }`}
                >
                  {confirmingBulk
                    ? unavailableCount === 1
                      ? t('series.parts.remove_unavailable_confirm_one')
                      : `Confirmar quitar ${unavailableCount} partes`
                    : unavailableCount === 1
                      ? t('series.parts.remove_unavailable_one')
                      : t('series.parts.remove_unavailable_other')}
                </button>
                {confirmingBulk && (
                  <button
                    type="button"
                    onClick={() => setConfirmingBulk(false)}
                    className="rounded-full px-3 py-1.5 text-[11px] font-semibold text-ink-subtle transition hover:bg-surface-raised hover:text-ink-soft active:scale-95"
                  >
                    {t('series.add_loading.cancel')}
                  </button>
                )}
              </div>
            </div>
          )}
          <ul className="mt-2 space-y-1">
            {series.parts.map((part, index) => {
              const isWatched = series.watched.includes(part.videoId)
              const duration = formatDuration(part.durationSeconds)
              const published = formatDate(part.publishedAt)

              return (
                <li
                  key={part.videoId}
                  className="flex items-center gap-1.5 rounded-2xl border border-transparent transition hover:bg-canvas/50"
                >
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
                        {duration && (
                          <span className="font-normal text-ink-faint">· {duration}</span>
                        )}
                        {published && (
                          <span className="font-normal text-ink-faint">· {published}</span>
                        )}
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
                    onClick={() => handleRemove(part.videoId)}
                    aria-label={`Quitar ${partLabel(part, index)} de la serie`}
                    title={
                      pendingVideoId === part.videoId
                        ? t('series.parts.remove_part_confirm_title')
                        : t('series.parts.remove_part_title')
                    }
                    className={`mr-1.5 grid size-7 shrink-0 place-items-center rounded-full border transition active:scale-90 ${
                      pendingVideoId === part.videoId
                        ? 'border-brand bg-brand text-ink-bright'
                        : 'border-line bg-surface text-ink-subtle hover:border-brand/40 hover:text-brand-soft'
                    }`}
                  >
                    <Icon.Trash className="size-3.5" />
                  </button>
                </li>
              )
            })}
          </ul>
          {pendingPart && (
            <p className="mt-2 rounded-2xl border border-brand/30 bg-brand/10 px-3 py-2 text-[11px] leading-relaxed text-brand-softer">
              {t('series.parts.remove_part_inline_confirm', {
                part_label: partLabel(pendingPart, pendingIndex)
              })}
            </p>
          )}
        </>
      ) : (
        <div className="mt-2 rounded-2xl border border-dashed border-line bg-canvas/50 px-4 py-8 text-center">
          <p className="text-sm font-medium text-ink-soft">{t('series.parts.empty_title')}</p>
          <p className="mt-1 text-xs text-ink-subtle">{t('series.parts.empty_body')}</p>
        </div>
      )}
    </>
  )
}
