import { useState } from 'react'

export function useAppRefreshState() {
  const [refreshing, setRefreshing] = useState(false)
  const [busyOperation, setBusyOperation] = useState<'series' | 'favorites'>('series')

  return {
    refreshing,
    setRefreshing,
    busyOperation,
    setBusyOperation
  }
}
