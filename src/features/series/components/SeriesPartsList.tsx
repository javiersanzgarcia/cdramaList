import { useState } from 'react'

import { partLabel } from '@/features/series/services/parts'
import { SeriesPartRow } from '@/features/series/components/SeriesPartRow'
import { SeriesPartsBulkOrder } from '@/features/series/components/SeriesPartsBulkOrder'
import { SeriesPartsToolbar } from '@/features/series/components/SeriesPartsToolbar'
import { SeriesPartsUnavailableNotice } from '@/features/series/components/SeriesPartsUnavailableNotice'
import { t } from '@/i18n'

import type React from 'react'
import type { Series } from '@/features/series/types'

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
      <SeriesPartsToolbar
        total={total}
        checkingAvailability={checkingAvailability}
        onCheckAvailability={() => void handleCheckAvailability()}
        onOpenBulkOrder={openBulkOrder}
        onAddParts={() => onAddParts(series)}
      />

      {availabilityMessage && (
        <p className="mt-2 rounded-2xl border border-line bg-canvas/70 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
          {availabilityMessage}
        </p>
      )}

      {bulkOrderOpen && (
        <SeriesPartsBulkOrder
          parts={series.parts}
          order={bulkOrder}
          onOrderChange={(videoId, value) =>
            setBulkOrder((current) => ({
              ...current,
              [videoId]: value
            }))
          }
          onCancel={() => setBulkOrderOpen(false)}
          onApply={applyBulkOrder}
        />
      )}

      {total > 0 ? (
        <>
          {unavailableCount > 0 && (
            <SeriesPartsUnavailableNotice
              unavailableCount={unavailableCount}
              confirmingBulk={confirmingBulk}
              onRemove={handleRemoveUnavailable}
              onCancel={() => setConfirmingBulk(false)}
            />
          )}
          <ul className="mt-2 space-y-1">
            {series.parts.map((part, index) => (
              <SeriesPartRow
                key={part.videoId}
                series={series}
                part={part}
                index={index}
                total={total}
                pending={pendingVideoId === part.videoId}
                onPlay={onPlay}
                onSetWatched={onSetWatched}
                onMovePart={onMovePart}
                onRemove={handleRemove}
              />
            ))}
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
