import { collectSeriesChannels } from '@/features/series/services/series'
import { formatDate, formatDuration } from '@/utils/format'
import { SeriesCover } from '@/features/series/components/SeriesCover'
import { SeriesMeta } from '@/features/series/components/SeriesMeta'
import { SeriesPlaybackBar } from '@/features/series/components/SeriesPlaybackBar'
import { SeriesStats } from '@/features/series/components/SeriesStats'
import { t } from '@/i18n'

import type React from 'react'
import type { Series, SeriesOriginCountry, SeriesStatus } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

interface SeriesSheetDetailsProps {
  series: Series
  tags: Tag[]
  watched: number
  total: number
  complete: boolean
  progress: number
  status: SeriesStatus
  pendingStatus: SeriesStatus | null
  onPlay: (series: Series, index: number) => void
  onToggleFavorite: (id: string) => void
  onToggleSuperFavorite: (id: string) => void
  onSetThumbnail: (id: string, thumbnail: string) => void
  onUpdateOriginCountry: (seriesId: string, originCountry: SeriesOriginCountry) => void
  onSetStatus: (status: SeriesStatus) => void
  onToggleTag: (seriesId: string, tagId: string) => void
  onCreateTag: (name: string) => string | null
}

export const SeriesSheetDetails: React.FC<SeriesSheetDetailsProps> = ({
  series,
  tags,
  watched,
  total,
  complete,
  progress,
  status,
  pendingStatus,
  onPlay,
  onToggleFavorite,
  onToggleSuperFavorite,
  onSetThumbnail,
  onUpdateOriginCountry,
  onSetStatus,
  onToggleTag,
  onCreateTag
}) => {
  const totalDuration = series.parts.reduce(
    (sum, part) => sum + (part.durationSeconds ?? 0),
    0
  )
  const missingDurations = series.parts.filter((part) => part.durationSeconds == null).length
  const totalLabel = formatDuration(totalDuration)
  const durationLabel = totalLabel
    ? `${totalLabel}${missingDurations > 0 ? '+' : ''}`
    : undefined
  const durationCaption =
    missingDurations === 0
      ? t('series.stats.duration_caption_total')
      : missingDurations === series.parts.length
        ? t('series.stats.duration_caption_none')
        : t('series.stats.duration_caption_partial')

  const expectedTotal = series.parts.reduce(
    (max, part) => Math.max(max, part.totalParts ?? 0),
    0
  )
  const publishedLabel = formatDate(
    series.parts
      .map((part) => part.publishedAt)
      .filter((date): date is string => Boolean(date))
      .sort()[0]
  )

  return (
    <>
      <SeriesCover
        series={series}
        watched={watched}
        total={total}
        onToggleFavorite={onToggleFavorite}
        onToggleSuperFavorite={onToggleSuperFavorite}
        onSetThumbnail={onSetThumbnail}
      />

      <SeriesPlaybackBar
        series={series}
        complete={complete}
        progress={progress}
        onPlay={onPlay}
      />

      <SeriesMeta
        series={series}
        channels={collectSeriesChannels(series)}
        publishedLabel={publishedLabel}
        status={status}
        pendingStatus={pendingStatus}
        total={total}
        complete={complete}
        tags={tags}
        onUpdateOriginCountry={onUpdateOriginCountry}
        onSetStatus={onSetStatus}
        onToggleTag={onToggleTag}
        onCreateTag={onCreateTag}
      />

      <SeriesStats
        total={total}
        expectedTotal={expectedTotal}
        watched={watched}
        durationLabel={durationLabel}
        durationCaption={durationCaption}
      />
    </>
  )
}
