import { useState } from 'react'
import type { PlayerState } from '@/types/app'

export function useAppOverlaysState() {
  const [tagManagerOpen, setTagManagerOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null)
  const [player, setPlayer] = useState<PlayerState | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addTargetId, setAddTargetId] = useState<string | null>(null)

  return {
    tagManagerOpen,
    setTagManagerOpen,
    accountOpen,
    setAccountOpen,
    selectedSeriesId,
    setSelectedSeriesId,
    player,
    setPlayer,
    addOpen,
    setAddOpen,
    addTargetId,
    setAddTargetId
  }
}
