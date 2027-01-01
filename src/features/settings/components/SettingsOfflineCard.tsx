import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'

interface SettingsOfflineCardProps {
  onOpenLibrary: () => void
  onExportData: () => void
}

export const SettingsOfflineCard: React.FC<SettingsOfflineCardProps> = ({
  onOpenLibrary,
  onExportData
}) => {
  const online = useOnlineStatus()

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div
          className={`grid size-10 shrink-0 place-items-center rounded-2xl ${
            online ? 'bg-success/10 text-success-soft' : 'bg-warning/10 text-warning-soft'
          }`}
        >
          <Icon.Cloud className="size-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-strong">
            {online
              ? t('settings.offline.connected_title')
              : t('settings.offline.disconnected_title')}
          </h2>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
            {online
              ? t('settings.offline.connected_description')
              : t('settings.offline.disconnected_description')}
          </p>
        </div>
      </div>
      {!online && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-soft"
          >
            {t('settings.offline.open_library')}
          </button>
          <button
            type="button"
            onClick={onExportData}
            className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-soft"
          >
            {t('settings.offline.export_data')}
          </button>
        </div>
      )}
    </section>
  )
}
