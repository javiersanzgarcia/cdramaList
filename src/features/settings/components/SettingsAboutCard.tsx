import { t } from '@/i18n'

import type React from 'react'

export const SettingsAboutCard: React.FC = () => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-linear-to-br from-brand to-warning text-xl font-black text-ink-bright shadow-lg shadow-brand/25">
          {t('app.brand_initial')}
        </div>
        <div>
          <p className="font-semibold">{t('app.name')}</p>
          <p className="text-xs text-ink-subtle">
            {t('settings.about.version', { version: __APP_VERSION__ })}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        {t('settings.about.description')}
      </p>
    </section>
  )
}
