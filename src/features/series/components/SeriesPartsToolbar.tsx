import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SeriesPartsToolbarProps {
  total: number
  checkingAvailability: boolean
  onCheckAvailability: () => void
  onOpenBulkOrder: () => void
  onAddParts: () => void
}

export const SeriesPartsToolbar: React.FC<SeriesPartsToolbarProps> = ({
  total,
  checkingAvailability,
  onCheckAvailability,
  onOpenBulkOrder,
  onAddParts
}) => (
  <div className="mt-4 space-y-2">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
      {t('series.parts.title')}
    </h3>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {total > 0 && (
        <button
          type="button"
          onClick={onCheckAvailability}
          disabled={checkingAvailability}
          className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft transition hover:bg-surface-strong hover:text-ink-bright active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Icon.RefreshCw className={`size-3.5 ${checkingAvailability ? 'animate-spin' : ''}`} />
          {checkingAvailability
            ? t('series.parts.checking_availability')
            : t('series.parts.check_availability')}
        </button>
      )}
      {total > 1 && (
        <button
          type="button"
          onClick={onOpenBulkOrder}
          className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft"
        >
          <Icon.Pencil className="size-3.5" />
          {t('series.parts.reorder')}
        </button>
      )}
      <button
        type="button"
        onClick={onAddParts}
        className="flex min-h-8 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-raised px-2 py-1.5 text-center text-[11px] font-semibold leading-tight text-ink-soft transition hover:bg-surface-strong hover:text-ink-bright active:scale-95"
      >
        <Icon.Plus className="size-3.5" />
        {t('series.add_header.eyebrow_add')}
      </button>
    </div>
  </div>
)
