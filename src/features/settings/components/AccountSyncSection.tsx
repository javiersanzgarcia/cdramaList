import type React from 'react'
import type { DriveSync, GoogleUser } from '@/features/sync/types'
import { formatDateTime } from '@/utils/format'
import { AccountDriveGuide } from '@/features/settings/components/AccountDriveGuide'
import * as Icon from '@/components/Icons'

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
    ? `${cleanupResult.removedSeries} ${cleanupResult.removedSeries === 1 ? 'serie eliminada' : 'series eliminadas'}${
        cleanupResult.unavailableParts > 0
          ? `, ${cleanupResult.unavailableParts} ${cleanupResult.unavailableParts === 1 ? 'parte marcada como no disponible' : 'partes marcadas como no disponibles'}`
          : ''
      }`
    : null

  const statusLabel = busy
    ? 'Sincronizando…'
    : drive.conflict
      ? 'Conflicto'
      : drive.status === 'error'
        ? 'Error'
        : drive.dirty
          ? 'Cambios pendientes'
          : drive.connected
            ? 'Conectado'
            : 'Sin conectar'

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
              Sincronización en Google Drive
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            Tus series se guardan en <span className="text-ink-soft">cdramalist.json</span>{' '}
            dentro de la carpeta privada de la app en tu Drive.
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
              Cuenta conectada
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-ink-strong">
              {accountEmail || 'Cuenta de Google'}
            </p>
            <p className="mt-1 text-[11px] text-ink-faint">
              {lastSync
                ? `Última sincronización: ${lastSync}`
                : 'Todavía no se ha sincronizado.'}
            </p>
            <p className="mt-1 text-[11px] text-ink-faint">
              {lastCleanup
                ? `Última comprobación de vídeos: ${lastCleanup}${cleanupText ? ` (${cleanupText})` : ''}`
                : 'Comprobación de vídeos: todavía no se ha realizado.'}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-strong">
                Sincronización automática
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-subtle">
                {drive.auto
                  ? 'Activa: los cambios se suben solos.'
                  : 'Desactivada: usa los botones manuales.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={drive.auto}
              aria-label="Sincronización automática"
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
                Cambios diferentes en este dispositivo y en Google Drive
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                Se han detectado cambios por ambos lados desde la última sincronización. Elige
                qué datos conservar; no se sobrescribirá nada sin tu decisión.
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">Local</p>
                  <p className="text-ink-subtle">
                    {drive.conflict.localSeries} series · {drive.conflict.localTags} etiquetas
                    {' · '}
                    {drive.conflict.localCollections} colecciones
                  </p>
                </div>
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">Drive</p>
                  <p className="text-ink-subtle">
                    {drive.conflict.remoteSeries} series · {drive.conflict.remoteTags}{' '}
                    etiquetas
                    {' · '}
                    {drive.conflict.remoteCollections} colecciones
                  </p>
                </div>
                <div className="rounded-xl bg-canvas/60 p-2">
                  <p className="font-semibold text-ink-strong">Combinado</p>
                  <p className="text-ink-subtle">
                    {drive.conflict.combinedSeries} series · {drive.conflict.combinedTags}{' '}
                    etiquetas
                    {' · '}
                    {drive.conflict.combinedCollections} colecciones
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
                  Combinar cambios
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void drive.resolveConflict('local')}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon.Upload className="size-4" />
                    Mantener este dispositivo
                  </button>
                  <button
                    type="button"
                    onClick={() => void drive.resolveConflict('remote')}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon.Download className="size-4" />
                    Usar Google Drive
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
                “Usar Google Drive” guarda antes una copia local que podrás deshacer desde
                Ajustes → Mis datos.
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
              {busy ? 'Sincronizando…' : 'Sincronizar y combinar'}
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
              Subir
            </button>
            <button
              type="button"
              onClick={() => void drive.download()}
              disabled={busy || Boolean(drive.conflict)}
              className="flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon.Download className="size-4" />
              Bajar
            </button>
          </div>

          <button
            type="button"
            onClick={drive.disconnect}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.CloudOff className="size-4" />
            Desconectar Google Drive
          </button>

          <p className="text-[11px] leading-relaxed text-ink-faint">
            Sincronizar combina ambos lados. Subir reemplaza la nube con este dispositivo y
            Bajar reemplaza este dispositivo con la nube.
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
              ? 'Conectando…'
              : user
                ? 'Reconectar Google Drive'
                : 'Conectar con Google Drive'}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-ink-faint">
            {user
              ? 'La sesión de Google ha caducado. Vuelve a conectar para reanudar la sincronización.'
              : 'Conecta tu cuenta de Google para activar la sincronización entre dispositivos.'}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Falta configurar <code>VITE_GOOGLE_CLIENT_ID</code>. Consulta el README para activar
          Google Drive.
        </p>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-2xl border border-success/15 bg-success/5 px-3 py-2.5 text-[11px] leading-relaxed text-success-softer/80">
        <Icon.Shield className="mt-0.5 size-4 shrink-0" />
        <span>
          Los datos se guardan en la carpeta privada <code>appDataFolder</code> de tu Google
          Drive. CdramaList solo puede acceder a sus propios archivos, no al resto de tu Drive.
        </span>
      </div>

      <AccountDriveGuide />
    </section>
  )
}
