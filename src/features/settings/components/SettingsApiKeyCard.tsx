import type React from 'react'
import { useEffect, useState } from 'react'
import * as Icon from '@/components/Icons'
import { useAppStore } from '@/store/appStore'
import {
  getYouTubeUsage,
  subscribeYouTubeUsage
} from '@/features/discovery/services/youtubeUsage'
import { YOUTUBE_DAILY_QUOTA } from '@/features/discovery/services/constants'
import { useYouTubeConfiguration } from '@/features/discovery/hooks/useYouTubeConfiguration'
import { t } from '@/i18n'

export const SettingsApiKeyCard: React.FC = () => {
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

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand-soft">
          <Icon.Key className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('settings.api_key.title')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            {t('settings.api_key.description')}
          </p>
        </div>
      </div>

      {apiKeyLocked ? (
        <p className="mt-3 rounded-2xl border border-success-strong/20 bg-success-strong/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-success-soft/80">
          {import.meta.env.DEV
            ? t('settings.api_key.locked_dev')
            : t('settings.api_key.locked_worker')}
        </p>
      ) : !import.meta.env.DEV ? (
        <p className="mt-3 rounded-2xl border border-line bg-canvas/70 px-3 py-2 text-[11px] leading-relaxed text-ink-subtle">
          {t('settings.api_key.proxy_missing')}
        </p>
      ) : (
        <div className="mt-3">
          <label htmlFor="youtube-api-key" className="text-xs font-medium text-ink-muted">
            {t('settings.api_key.key_label')}
          </label>
          <div className="relative mt-1.5">
            <Icon.Key className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
            <input
              id="youtube-api-key"
              name="youtube-api-key"
              type={showKey ? 'text' : 'password'}
              value={draftKey}
              onChange={(event) => setDraftKey(event.target.value)}
              placeholder={t('settings.api_key.key_placeholder')}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-2xl border border-line bg-canvas/70 py-3 pl-10 pr-12 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
            />
            <button
              type="button"
              onClick={() => setShowKey((value) => !value)}
              aria-label={
                showKey ? t('settings.api_key.hide_key') : t('settings.api_key.show_key')
              }
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition hover:bg-surface-raised hover:text-ink-bright"
            >
              {showKey ? <Icon.EyeOff className="size-4" /> : <Icon.Eye className="size-4" />}
            </button>
          </div>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={handleSaveKey}
              disabled={!draftKey.trim() || saved}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/20 transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saved ? <Icon.Check className="size-4" /> : <Icon.Key className="size-4" />}
              {saved ? t('settings.api_key.saved') : t('settings.api_key.save_key')}
            </button>
            {apiKey.length > 0 && (
              <button
                type="button"
                onClick={handleClearKey}
                className="rounded-2xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99]"
              >
                {t('settings.common.delete')}
              </button>
            )}
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
            {t('settings.api_key.storage_note')}
          </p>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-ink-faint">
        {t('settings.api_key.usage_count', {
          count: usage.count,
          limit: YOUTUBE_DAILY_QUOTA.toLocaleString('es-ES'),
          percent: Math.round((usage.count / YOUTUBE_DAILY_QUOTA) * 100),
          last_request_suffix: lastRequestLabel
            ? t('discovery.candidates.usage_last', { time: lastRequestLabel })
            : ''
        })}
      </p>
    </section>
  )
}
