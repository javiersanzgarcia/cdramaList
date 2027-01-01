import * as Icon from '@/components/Icons'
import { useAppStore } from '@/store/appStore'
import { t } from '@/i18n'

import type React from 'react'

export const SettingsPlaybackCard: React.FC = () => {
  const autoNext = useAppStore((state) => state.autoNext)
  const setAutoNext = useAppStore((state) => state.setAutoNext)

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand-soft">
          <Icon.Play className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('settings.playback.title')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {t('settings.playback.description')}
          </p>
        </div>
      </div>

      <label className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-canvas/70 px-3 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-strong">
            {t('settings.playback.auto_next')}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">
            {t('settings.playback.auto_next_description')}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoNext}
          onClick={() => setAutoNext(!autoNext)}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
            autoNext ? 'border-brand/40 bg-brand' : 'border-line-strong bg-surface-raised'
          }`}
        >
          <span
            className={`inline-block size-5 transform rounded-full bg-white shadow transition ${
              autoNext ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </label>
    </section>
  )
}
