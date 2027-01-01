import { AccountGoogleSection } from '@/features/settings/components/AccountGoogleSection'
import { AccountSyncSection } from '@/features/settings/components/AccountSyncSection'
import { useSheet } from '@/hooks/useSheet'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'
import { APP_CONFIGURATION } from '@/config/appConfiguration'
import { t } from '@/i18n'

import type React from 'react'
import type { DriveSync, GoogleUser } from '@/features/sync/types'

interface AccountSheetProps {
  user: GoogleUser | null
  drive: DriveSync
  onClose: () => void
}

export const AccountSheet: React.FC<AccountSheetProps> = ({ user, drive, onClose }) => {
  const { googleClientId: clientId } = APP_CONFIGURATION
  useSheet(onClose)
  const dialogRef = useDialogFocus<HTMLDivElement>()

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-sheet-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={UI_LABELS.close}
        className="absolute inset-0 animate-fade-in bg-overlay/70 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        className="no-scrollbar relative max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl border-t border-line bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line/80 bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-bright">
              {t('settings.account.eyebrow')}
            </p>
            <h2 id="account-sheet-title" className="truncate text-lg font-bold">
              {t('settings.account.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_LABELS.close}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-raised/80 text-ink-soft transition hover:text-ink-bright active:scale-90"
          >
            <Icon.X className="size-5" />
          </button>
        </div>

        <div className="space-y-4 px-4 pt-4">
          <AccountGoogleSection user={user} clientId={clientId} drive={drive} />
          <AccountSyncSection user={user} clientId={clientId} drive={drive} />
        </div>
      </div>
    </div>
  )
}
