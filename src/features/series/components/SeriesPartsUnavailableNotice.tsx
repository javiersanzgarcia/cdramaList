import { t } from '@/i18n'

import type React from 'react'

interface SeriesPartsUnavailableNoticeProps {
  unavailableCount: number
  confirmingBulk: boolean
  onRemove: () => void
  onCancel: () => void
}

export const SeriesPartsUnavailableNotice: React.FC<SeriesPartsUnavailableNoticeProps> = ({
  unavailableCount,
  confirmingBulk,
  onRemove,
  onCancel
}) => (
  <div className="mt-2 rounded-2xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-[11px] leading-relaxed text-danger-soft">
    <p>
      {t('series.parts.unavailable_notice', {
        message:
          unavailableCount === 1
            ? t('series.parts.unavailable_notice_one')
            : t('series.parts.unavailable_notice_other', { count: unavailableCount })
      })}
    </p>
    <div className="mt-2 flex items-center gap-2">
      <button
        type="button"
        onClick={onRemove}
        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
          confirmingBulk
            ? 'bg-danger text-ink-bright'
            : 'bg-danger/15 text-danger-soft hover:bg-danger/25'
        }`}
      >
        {confirmingBulk
          ? unavailableCount === 1
            ? t('series.parts.remove_unavailable_confirm_one')
            : `Confirmar quitar ${unavailableCount} partes`
          : unavailableCount === 1
            ? t('series.parts.remove_unavailable_one')
            : t('series.parts.remove_unavailable_other')}
      </button>
      {confirmingBulk && (
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full px-3 py-1.5 text-[11px] font-semibold text-ink-subtle transition hover:bg-surface-raised hover:text-ink-soft active:scale-95"
        >
          {t('series.add_loading.cancel')}
        </button>
      )}
    </div>
  </div>
)
