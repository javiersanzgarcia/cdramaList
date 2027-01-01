import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SeriesRefreshActionsProps {
  refreshing: boolean
  deepRefresh: boolean
  lastRefreshLabel: string | null
  semanticConfigured: boolean
  onRefresh: (deep: boolean) => void
}

export const SeriesRefreshActions: React.FC<SeriesRefreshActionsProps> = ({
  refreshing,
  deepRefresh,
  lastRefreshLabel,
  semanticConfigured,
  onRefresh
}) => (
  <>
    <button
      type="button"
      onClick={() => onRefresh(false)}
      disabled={refreshing}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm font-semibold text-brand-softer transition hover:border-brand/50 hover:bg-brand/15 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Icon.RefreshCw className={`size-4 ${refreshing && !deepRefresh ? 'animate-spin' : ''}`} />
      {refreshing && !deepRefresh
        ? t('series.refresh.searching')
        : t('series.refresh.action')}
    </button>

    <button
      type="button"
      onClick={() => onRefresh(true)}
      disabled={refreshing}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line-strong bg-canvas/50 px-4 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand/40 hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Icon.Search className={`size-4 ${refreshing && deepRefresh ? 'animate-pulse' : ''}`} />
      {refreshing && deepRefresh
        ? t('series.refresh.deep_searching')
        : t('series.refresh.deep_action')}
    </button>
    <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
      {t('series.refresh.deep_hint')}
    </p>

    {lastRefreshLabel && (
      <p className="px-1 text-[11px] leading-relaxed text-ink-faint">
        {t('series.refresh.last_auto_review', { date: lastRefreshLabel })}
      </p>
    )}

    {!semanticConfigured && (
      <p className="text-[11px] leading-relaxed text-ink-subtle">
        {t('series.refresh.semantic_disabled')}
      </p>
    )}
  </>
)
