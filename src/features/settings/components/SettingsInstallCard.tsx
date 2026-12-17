import type React from 'react'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

interface SettingsInstallCardProps {
  canInstall: boolean
  onInstall: () => void
}

export const SettingsInstallCard: React.FC<SettingsInstallCardProps> = ({
  canInstall,
  onInstall
}) => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <h2 className="text-sm font-semibold text-ink-strong">{t('settings.install.title')}</h2>

      {canInstall ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {t('settings.install.description')}
          </p>
          <button
            type="button"
            onClick={onInstall}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/25 transition hover:bg-brand-bright active:scale-[0.99]"
          >
            <Icon.Download className="size-4" />
            {t('settings.install.install_button')}
          </button>
        </>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Abre el menú del navegador y elige{' '}
          <span className="font-medium text-ink-strong">«Añadir a pantalla de inicio»</span>{' '}
          para usar la app como una aplicación nativa.
        </p>
      )}
    </section>
  )
}
