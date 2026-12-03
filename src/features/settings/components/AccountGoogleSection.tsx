import type React from 'react'
import type { DriveSync, GoogleUser } from '@/features/sync/types'
import * as Icon from '@/shared/components/Icons'

interface AccountGoogleSectionProps {
  user: GoogleUser | null
  clientId: string
  drive: DriveSync
}

export const AccountGoogleSection: React.FC<AccountGoogleSectionProps> = ({
  user,
  clientId,
  drive
}) => {
  const busy = drive.busy
  const signedIn = Boolean(user) || drive.connected
  const accountName = user?.name ?? drive.email ?? 'Cuenta de Google'
  const accountEmail = user?.email ?? drive.email ?? ''

  return (
    <section className="rounded-3xl border border-line bg-surface/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-paper/95 text-ink-inverse">
          <Icon.Google className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink-strong">Cuenta de Google</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            Conecta tu cuenta para sincronizar tus series entre dispositivos con una carpeta
            privada de Google Drive.
          </p>
        </div>
      </div>

      {signedIn ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-canvas/60 p-3 ring-1 ring-line">
          {user?.picture ? (
            <img
              src={user.picture}
              alt=""
              referrerPolicy="no-referrer"
              className="size-10 shrink-0 rounded-full object-cover ring-1 ring-line-strong"
            />
          ) : (
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-warning text-sm font-bold text-ink-bright">
              {accountName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{accountName}</p>
            <p className="truncate text-xs text-ink-subtle">{accountEmail}</p>
          </div>
          <button
            type="button"
            onClick={drive.disconnect}
            disabled={busy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:border-brand/40 hover:text-brand-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.LogOut className="size-3.5" />
            Salir
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => void drive.connect()}
            disabled={busy || !clientId}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-semibold text-ink-inverse shadow-lg shadow-overlay/20 transition hover:bg-paper-soft active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.Google className="size-5" />
            {busy ? 'Conectando…' : 'Conectar con Google Drive'}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-ink-faint">
            Se pedirá permiso para guardar un archivo privado de CdramaList en tu Drive. La app
            no puede ver el resto de tus archivos.
          </p>
        </div>
      )}

      {!clientId && (
        <p className="mt-3 rounded-2xl border border-brand/20 bg-brand/10 px-3 py-2 text-[11px] leading-relaxed text-brand-softer">
          Falta configurar <code>VITE_GOOGLE_CLIENT_ID</code>. Consulta el README para activar
          Google Drive.
        </p>
      )}
    </section>
  )
}
