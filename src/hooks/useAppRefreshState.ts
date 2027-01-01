import { useState } from 'react'

import type { Dispatch, SetStateAction } from 'react'

export type BusyOperation = 'series' | 'favorites'

interface UseAppRefreshStateResult {
  refreshing: boolean
  setRefreshing: Dispatch<SetStateAction<boolean>>
  busyOperation: BusyOperation
  setBusyOperation: Dispatch<SetStateAction<BusyOperation>>
}

export function useAppRefreshState(): UseAppRefreshStateResult {
  const [refreshing, setRefreshing] = useState(false)
  const [busyOperation, setBusyOperation] = useState<'series' | 'favorites'>('series')

  return {
    refreshing,
    setRefreshing,
    busyOperation,
    setBusyOperation
  }
}
