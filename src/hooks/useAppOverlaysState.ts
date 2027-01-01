import { useState } from 'react'

import type { Dispatch, SetStateAction } from 'react'
import type { PlayerState } from '@/types/app'

interface UseAppOverlaysStateResult {
  tagManagerOpen: boolean
  setTagManagerOpen: Dispatch<SetStateAction<boolean>>
  accountOpen: boolean
  setAccountOpen: Dispatch<SetStateAction<boolean>>
  selectedSeriesId: string | null
  setSelectedSeriesId: Dispatch<SetStateAction<string | null>>
  player: PlayerState | null
  setPlayer: Dispatch<SetStateAction<PlayerState | null>>
  addOpen: boolean
  setAddOpen: Dispatch<SetStateAction<boolean>>
  addTargetId: string | null
  setAddTargetId: Dispatch<SetStateAction<string | null>>
}

export function useAppOverlaysState(): UseAppOverlaysStateResult {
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
