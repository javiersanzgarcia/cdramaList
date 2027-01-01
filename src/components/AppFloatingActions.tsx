import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { t } from '@/i18n'

import type React from 'react'

interface AppFloatingActionsProps {
  reviewCount: number
  showAdd: boolean
  onReview: () => void
  onAdd: () => void
}

export const AppFloatingActions: React.FC<AppFloatingActionsProps> = ({
  reviewCount,
  showAdd,
  onReview,
  onAdd
}) => {
  if (reviewCount === 0 && !showAdd) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-20 mx-auto flex w-full max-w-md flex-col items-end gap-3 px-4">
      {reviewCount > 0 && (
        <button
          type="button"
          onClick={onReview}
          className="pointer-events-auto flex items-center gap-2 self-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-ink-bright shadow-xl shadow-brand/30 transition hover:bg-brand-bright active:scale-95"
        >
          <Icon.Sparkles className="size-4" />
          {t('review.review_updates_button', { count: reviewCount })}
        </button>
      )}

      {showAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={UI_LABELS.addSeries}
          className="pointer-events-auto grid size-12 place-items-center rounded-full bg-brand text-ink-bright shadow-xl shadow-brand/30 transition hover:bg-brand-bright active:scale-95"
        >
          <Icon.Plus className="size-5" />
        </button>
      )}
    </div>
  )
}
