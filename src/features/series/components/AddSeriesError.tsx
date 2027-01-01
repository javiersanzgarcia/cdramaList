import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface AddSeriesErrorProps {
  isAddMode: boolean
  error: string
  onBack: () => void
  onOpenSettings: () => void
}

export const AddSeriesError: React.FC<AddSeriesErrorProps> = ({
  isAddMode,
  error,
  onBack,
  onOpenSettings
}) => {
  return (
    <div className="py-8 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand-soft">
        <Icon.Info className="size-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-ink">
        {isAddMode ? t('series.add_error.title_add') : t('series.add_error.title_create')}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{error}</p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-2xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99]"
        >
          {t('series.add_error.back')}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex-1 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-ink-bright transition hover:bg-brand-bright active:scale-[0.99]"
        >
          {t('series.add_error.open_settings')}
        </button>
      </div>
    </div>
  )
}
