import { formatDateTime } from '@/utils/format'
import { AccountDriveGuide } from '@/features/settings/components/AccountDriveGuide'
import * as Icon from '@/components/Icons'
import { t } from '@/i18n'

import type React from 'react'
import type { DriveSync, GoogleUser } from '@/features/sync/types'

interface AccountSyncSectionProps {
  user: GoogleUser | null
  clientId: string
  drive: DriveSync
}

export const AccountSyncSection: React.FC<AccountSyncSectionProps> = ({
  user,
  clientId,
  drive
}) => {
  const busy = drive.busy
  const accountEmail = user?.email ?? drive.email ?? ''
  const lastSync = formatDateTime(drive.lastSyncedAt ?? undefined)
  const lastCleanup = formatDateTime(drive.lastCleanupAt ?? undefined)
  const cleanupResult = drive.lastCleanupResult
  const cleanupText = cleanupResult
    ? t('settings.sync.cleanup_result', {
        series_removed: t('settings.sync.cleanup_series_removed', {
          count: cleanupResult.removedSeries
        }),
        parts_suffix:
          cleanupResult.unavailableParts > 0
            ? `, ${t('settings.sync.cleanup_parts_unavailable', {
                count: cleanupResult.unavailableParts
              })}`
            : ''
      })
    : null

  const statusLabel = busy
    ? t('settings.sync.status.syncing')
    : drive.conflict
      ? t('settings.sync.status.conflict')
      : drive.status === 'error'
        ? t('settings.sync.status.error')
        : drive.dirty
          ? t('settings.sync.status.pending_changes')
          : drive.connected
            ? t('settings.sync.status.connected')
            : t('settings.sync.status.disconnected')

  const statusClass = busy
    ? 'bg-warning/15 text-warning-soft'
    : drive.conflict || drive.status === 'error' || drive.dirty
      ? 'bg-brand/15 text-brand-soft'
      : drive.connected
        ? 'bg-success/15 text-success-soft'
        : 'bg-surface-raised text-ink-muted'

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-warning/10 text-warning-soft">
          <Icon.Cloud className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-ink-strong">
              {t('settings.sync.title')}
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            {t('settings.sync.description')}
          </p>
        </div>
      </div>

      {drive.message && (
        <p
          className={`mt-3 rounded-2xl border px-3 py-2 text-[11px] leading-relaxed ${
            drive.message.kind === 'error'
              ? 'border-brand/20 bg-brand/10 text-brand-softer'
              : drive.message.kind === 'ok'
                ? 'border-success/20 bg-success/10 text-success-softer'
                : 'border-line-strong bg-canvas/60 text-ink-soft'
          }`}
        >
          {drive.message.text}
        </p>
      )}

      {drive.connected ? (
        <div className="mt-3 space-y-2">
          <div className="rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              {t('settings.sync.connected_account_label')}
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-ink-strong">
              {accountEmail || t('settings.account.google.title')}
            </p>
            <p className="mt-1 text-[11px] text-ink-faint">
              {lastSync
                ? t('settings.sync.last_sync', { datetime: lastSync })
                : t('settings.sync.never_synced')}
            </p>
            <p className="mt-1 text-[11px] text-ink-faint">
              {lastCleanup
                ? t('settings.sync.last_cleanup', {
                    datetime: lastCleanup,
                    result_suffix: cleanupText ? ` (${cleanupText})` : ''
                  })
                : t('settings.sync.never_cleaned')}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-strong">
                {t('settings.sync.auto_label')}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">
                {drive.auto ? t('settings.sync.auto_on') : t('settings.sync.auto_off')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={drive.auto}
              aria-label={t('settings.sync.auto_label')}
              onClick={() => drive.setAuto(!drive.auto)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                drive.auto ? 'bg-brand' : 'bg-surface-strong'
              }`}
            >
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-paper shadow transition-all ${
                  drive.auto ? 'left-5.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {drive.conflict ? (
            <div className="rounded-2xl border border-warning/30 bg-warning/10 p-3">
              <p className="text-xs font-semibold text-ink-strong">
                {t('settings.sync.conflict.title')}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                {t('settings.sync.conflict.description')}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">
                    {t('settings.sync.conflict.column_local')}
                  </p>
                  <p className="text-ink-subtle">
                    {t('settings.sync.count.series_other', { count: drive.conflict.localSeries })} · {t('settings.sync.count.tags_other', { count: drive.conflict.localTags })} · {t('settings.sync.count.collections_other', { count: drive.conflict.localCollections })}
                  </p>
                </div>
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">
                    {t('settings.sync.conflict.column_drive')}
                  </p>
                  <p className="text-ink-subtle">
                    {t('settings.sync.count.series_other', { count: drive.conflict.remoteSeries })} · {t('settings.sync.count.tags_other', { count: drive.conflict.remoteTags })} · {t('settings.sync.count.collections_other', { count: drive.conflict.remoteCollections })}
                  </p>
                </div>
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">
                    {t('settings.sync.conflict.column_combined')}
                  </p>
                  <p className="text-ink-subtle">
                    {t('settings.sync.count.series_other', { count: drive.conflict.combinedSeries })} · {t('settings.sync.count.tags_other', { count: drive.conflict.combinedTags })} · {t('settings.sync.count.collections_other', { count: drive.conflict.combinedCollections })}
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => void drive.resolveConflict('merge')}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-xs font-semibold text-ink-bright shadow-lg shadow-brand/25 transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon.RefreshCw className="size-4" />
                  {t('settings.sync.conflict.merge')}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void drive.resolveConflict('local')}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon.Upload className="size-4" />
                    {t('settings.sync.conflict.keep_local')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void drive.resolveConflict('remote')}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon.Download className="size-4" />
                    {t('settings.sync.conflict.use_remote')}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
                {t('settings.sync.conflict.remote_note')}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void drive.syncNow()}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink-bright shadow-lg shadow-brand/25 transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon.RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} />
              {busy ? t('settings.sync.status.syncing') : t('settings.sync.sync_now')}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void drive.upload()}
              disabled={busy || Boolean(drive.conflict)}
              className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon.Upload className="size-4" />
              {t('settings.sync.upload')}
            </button>
            <button
              type="button"
              onClick={() => void drive.download()}
              disabled={busy || Boolean(drive.conflict)}
              className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon.Download className="size-4" />
              {t('settings.sync.download')}
            </button>
          </div>

          <button
            type="button"
            onClick={drive.disconnect}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.CloudOff className="size-4" />
            {t('settings.sync.disconnect')}
          </button>

          <p className="text-[11px] leading-relaxed text-ink-faint">
            {t('settings.sync.modes_note')}
          </p>
        </div>
      ) : clientId ? (
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => void drive.connect()}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-semibold text-ink-inverse shadow-lg shadow-overlay/20 transition hover:bg-paper-soft active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.Google className="size-5" />
            {busy
              ? t('settings.sync.connecting')
              : user
                ? t('settings.sync.reconnect')
                : t('settings.sync.connect')}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-ink-faint">
            {user
              ? t('settings.sync.session_expired')
              : t('settings.sync.connect_explanation')}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {t('settings.sync.missing_client_id')}
        </p>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-2xl border border-success/15 bg-success/5 px-3 py-2.5 text-[11px] leading-relaxed text-success-softer/80">
        <Icon.Shield className="mt-0.5 size-4 shrink-0" />
        <span>{t('settings.sync.privacy_note')}</span>
      </div>

      <AccountDriveGuide />
    </section>
  )
}
