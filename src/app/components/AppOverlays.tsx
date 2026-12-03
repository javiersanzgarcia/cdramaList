import type React from 'react'
import { AccountSheet } from '@/features/settings/components/AccountSheet'
import { AddSeriesSheet } from '@/features/series/components/AddSeriesSheet'
import { SeriesSheet } from '@/features/series/components/SeriesSheet'
import { PlayerSheet } from '@/features/playback/components/PlayerSheet'
import { TagManagerSheet } from '@/features/tags/components/TagManagerSheet'
import { AppFloatingActions } from '@/app/components/AppFloatingActions'
import { BusyOverlay } from '@/shared/components/BusyOverlay'

interface AppOverlaysProps {
  showFloatingActions: boolean
  reviewCount: number
  showAdd: boolean
  onReview: () => void
  onAddSeries: () => void
  seriesSheet: React.ComponentProps<typeof SeriesSheet> | null
  playerSheet: React.ComponentProps<typeof PlayerSheet> | null
  addSheet: React.ComponentProps<typeof AddSeriesSheet> | null
  accountSheet: React.ComponentProps<typeof AccountSheet> | null
  tagSheet: React.ComponentProps<typeof TagManagerSheet> | null
  busyOpen: boolean
  busyTitle: string
  busyMessage: string
}

export const AppOverlays: React.FC<AppOverlaysProps> = ({
  showFloatingActions,
  reviewCount,
  showAdd,
  onReview,
  onAddSeries,
  seriesSheet,
  playerSheet,
  addSheet,
  accountSheet,
  tagSheet,
  busyOpen,
  busyTitle,
  busyMessage
}) => {
  return (
    <>
      {showFloatingActions && (
        <AppFloatingActions
          reviewCount={reviewCount}
          showAdd={showAdd}
          onReview={onReview}
          onAdd={onAddSeries}
        />
      )}

      {seriesSheet && <SeriesSheet key={seriesSheet.series.id} {...seriesSheet} />}

      {playerSheet && <PlayerSheet {...playerSheet} />}

      {addSheet && <AddSeriesSheet {...addSheet} />}

      {accountSheet && <AccountSheet {...accountSheet} />}

      {tagSheet && <TagManagerSheet {...tagSheet} />}

      <BusyOverlay open={busyOpen} title={busyTitle} message={busyMessage} />
    </>
  )
}
