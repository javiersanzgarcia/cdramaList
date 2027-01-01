import { useEffect, useState } from 'react'

import { useAppStore } from '@/store/appStore'
import {
  getYouTubeUsage,
  subscribeYouTubeUsage
} from '@/features/discovery/services/youtubeUsage'
import { YOUTUBE_DAILY_QUOTA } from '@/features/discovery/services/constants'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'

interface UseSettingsApiKeyResult {
  apiKey: string
  apiKeyLocked: boolean
  draftKey: string
  setDraftKey: (value: string) => void
  showKey: boolean
  toggleShowKey: () => void
  saved: boolean
  usageCount: number
  usageLimitLabel: string
  usagePercent: number
  lastRequestLabel: string | null
  handleSaveKey: () => void
  handleClearKey: () => void
}

export function useSettingsApiKey(): UseSettingsApiKeyResult {
  const { apiKey, apiKeyLocked } = useYouTubeConfiguration()
  const setApiKeyOverride = useAppStore((state) => state.setApiKeyOverride)
  const [draftKey, setDraftKey] = useState(apiKey)
  const [showKey, setShowKey] = useState(false)
  const [usage, setUsage] = useState(getYouTubeUsage)

  useEffect(() => subscribeYouTubeUsage(() => setUsage(getYouTubeUsage())), [])

  const saved = draftKey.trim() === apiKey && apiKey.length > 0
  const lastRequestLabel = usage.lastRequestAt
    ? new Date(usage.lastRequestAt).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit'
      })
    : null

  function handleSaveKey() {
    const value = draftKey.trim()
    if (!value) return
    setApiKeyOverride(value)
    setShowKey(false)
  }

  function handleClearKey() {
    setDraftKey('')
    setApiKeyOverride('')
    setShowKey(false)
  }

  function toggleShowKey() {
    setShowKey((value) => !value)
  }

  return {
    apiKey,
    apiKeyLocked,
    draftKey,
    setDraftKey,
    showKey,
    toggleShowKey,
    saved,
    usageCount: usage.count,
    usageLimitLabel: YOUTUBE_DAILY_QUOTA.toLocaleString('es-ES'),
    usagePercent: Math.round((usage.count / YOUTUBE_DAILY_QUOTA) * 100),
    lastRequestLabel,
    handleSaveKey,
    handleClearKey
  }
}
