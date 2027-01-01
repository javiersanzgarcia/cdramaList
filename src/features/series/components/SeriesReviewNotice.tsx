import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SeriesReviewNoticeProps {
  reviewRemaining: number
  onReviewNext: () => void
}

export const SeriesReviewNotice: React.FC<SeriesReviewNoticeProps> = ({
  reviewRemaining,
  onReviewNext
}) => {
  if (reviewRemaining <= 0) return null

  return (
    <div className="mb-3 rounded-2xl border border-brand/30 bg-brand/10 p-3">
      <div className="flex items-start gap-2">
        <Icon.Sparkles className="mt-0.5 size-4 shrink-0 text-brand-soft" />
        <p className="text-[11px] leading-relaxed text-brand-softest">
          Esta serie tiene novedades y{' '}
          {reviewRemaining === 1 ? 'queda 1 serie' : `quedan ${reviewRemaining} series`} por
          revisar.
        </p>
      </div>
      <button
        type="button"
        onClick={onReviewNext}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-ink-bright transition hover:bg-brand-bright active:scale-[0.99]"
      >
        {t('series.review_notice.review_next')}
        <Icon.ChevronRight className="size-4" />
      </button>
    </div>
  )
}
