import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

export const SettingsPartsCard: React.FC = () => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-surface-raised/80 text-ink-muted">
          <Icon.Info className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('settings.parts.title')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            {t('settings.parts.description')}
          </p>
        </div>
      </div>
    </section>
  )
}
