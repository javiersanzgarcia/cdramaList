import type React from 'react'
import type { DriveSyncStatus, GoogleUser } from '@/features/sync/types'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

interface TopBarProps {
  eyebrow: string
  title: string
  canInstall: boolean
  onInstall: () => void
  user: GoogleUser | null
  syncDirty: boolean
  syncStatus: DriveSyncStatus
  onOpenAccount: () => void
}

function syncDotClass(status: DriveSyncStatus, dirty: boolean): string | null {
  if (status === 'error') return 'bg-danger'
  if (status === 'syncing' || status === 'connecting') return 'animate-pulse bg-warning'
  if (status === 'synced') return dirty ? 'bg-warning' : 'bg-success'
  return null
}

export const TopBar: React.FC<TopBarProps> = ({
  eyebrow,
  title,
  canInstall,
  onInstall,
  user,
  syncDirty,
  syncStatus,
  onOpenAccount
}) => {
  const dotClass = syncDotClass(syncStatus, syncDirty)
  const syncLabel =
    syncStatus === 'error'
      ? t('sync.drive_error')
      : syncStatus === 'syncing' || syncStatus === 'connecting'
        ? t('sync.drive_syncing')
        : syncStatus === 'synced'
          ? syncDirty
            ? t('sync.drive_pending')
            : t('sync.drive_synced')
          : t('sync.drive_disconnected')

  return (
    <header className="sticky top-0 z-20 border-b border-line-soft/80 bg-canvas/85 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-[calc(env(safe-area-inset-top)_+_0.9rem)]">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-warning text-lg font-black text-ink-bright shadow-lg shadow-brand/25">
            {t('app.brand_initial')}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-bright">
              {eyebrow}
            </p>
            <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              aria-label={t('app.install_aria_label')}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft transition hover:text-ink-bright active:scale-95"
            >
              <Icon.Download className="size-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={`Abrir cuenta y sincronización. ${syncLabel}`}
            title={syncLabel}
            className="relative grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft transition hover:text-ink-bright active:scale-95"
          >
            <span className="absolute inset-0 overflow-hidden rounded-full">
              {user?.picture ? (
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center">
                  <Icon.User className="size-5" />
                </span>
              )}
            </span>

            {dotClass && (
              <span
                aria-hidden="true"
                className={`absolute right-0 top-0 z-10 size-2.5 rounded-full border-2 border-canvas ${dotClass}`}
              />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
