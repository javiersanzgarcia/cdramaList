import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { GoogleUser } from '@/features/sync/types'

interface SettingsAccountCardProps {
  googleUser: GoogleUser | null
  syncEnabled: boolean
  syncDirty: boolean
  onOpenAccount: () => void
}

export const SettingsAccountCard: React.FC<SettingsAccountCardProps> = ({
  googleUser,
  syncEnabled,
  syncDirty,
  onOpenAccount
}) => {
  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <button
        type="button"
        onClick={onOpenAccount}
        className="flex w-full items-center gap-3 text-left"
      >
        {googleUser?.picture ? (
          <img
            src={googleUser.picture}
            alt=""
            referrerPolicy="no-referrer"
            className="size-12 shrink-0 rounded-full object-cover ring-1 ring-line-strong"
          />
        ) : (
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-raised text-ink-soft">
            <Icon.User className="size-6" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink-strong">
            {t('settings.account.title')}
          </h2>
          <p className="truncate text-xs text-ink-subtle">
            {googleUser ? googleUser.email : t('settings.account.sign_in_google')}
          </p>
          <p
            className={`mt-0.5 text-[11px] ${
              syncEnabled
                ? syncDirty
                  ? 'text-brand-soft'
                  : 'text-success-soft'
                : 'text-ink-faint'
            }`}
          >
            {syncEnabled
              ? syncDirty
                ? t('settings.account.status.pending_upload')
                : t('settings.account.status.active')
              : t('settings.account.status.local_only')}
          </p>
        </div>
        <Icon.ChevronRight className="size-5 shrink-0 text-ink-subtle" />
      </button>
    </section>
  )
}
