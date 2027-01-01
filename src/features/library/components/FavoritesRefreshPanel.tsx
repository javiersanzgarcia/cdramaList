import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { FavoritesMessage } from '@/features/library/types'

interface FavoritesRefreshPanelProps {
  busy: boolean
  message: FavoritesMessage | null
  hasSuperFavorites: boolean
  lastRefreshAt?: number
  onRefresh: () => void
}

export const FavoritesRefreshPanel: React.FC<FavoritesRefreshPanelProps> = ({
  busy,
  message,
  hasSuperFavorites,
  lastRefreshAt,
  onRefresh
}) => {
  const lastRefreshLabel = lastRefreshAt
    ? new Date(lastRefreshAt).toLocaleString('es-ES', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : null
  return (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        onClick={onRefresh}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm font-semibold text-brand-softer transition hover:border-brand/50 hover:bg-brand/15 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Icon.RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} />
        {busy
          ? t('library.favorites_refresh.refresh_busy')
          : t('library.favorites_refresh.refresh_button')}
      </button>

      {hasSuperFavorites && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-relaxed text-ink-subtle">
          <Icon.Star className="mt-0.5 size-3.5 shrink-0 text-warning-soft" />
          {t('library.favorites_refresh.superfavorites_hint')}
        </p>
      )}

      {lastRefreshLabel && (
        <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
          {t('library.favorites_refresh.last_refresh', { datetime: lastRefreshLabel })}
        </p>
      )}

      {message && (
        <p
          className={`rounded-2xl border px-3 py-2 text-[11px] leading-relaxed ${
            message.kind === 'error'
              ? 'border-brand/20 bg-brand/10 text-brand-softer'
              : 'border-line-strong bg-canvas/60 text-ink-soft'
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}
