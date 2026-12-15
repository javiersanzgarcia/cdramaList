import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import * as Icon from '@/components/Icons'
import { UI_LABELS } from '@/utils/constants'

interface BackupPassphraseDialogProps {
  mode: 'export' | 'import'
  busy: boolean
  onClose: () => void
  onSubmit: (passphrase: string) => void
}

export const BackupPassphraseDialog: React.FC<BackupPassphraseDialogProps> = ({
  mode,
  busy,
  onClose,
  onSubmit
}) => {
  const [passphrase, setPassphrase] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassphrase, setShowPassphrase] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const mismatched = mode === 'export' && Boolean(confirmation) && passphrase !== confirmation
  const disabled = busy || !passphrase || mismatched

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!disabled) onSubmit(passphrase)
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-overlay/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-passphrase-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={UI_LABELS.close}
        className="absolute inset-0"
      />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm rounded-3xl border border-line bg-surface p-5 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={UI_LABELS.close}
          disabled={busy}
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-ink-muted transition hover:bg-surface-raised hover:text-ink-bright disabled:opacity-40"
        >
          <Icon.X className="size-4" />
        </button>

        <h2
          id="backup-passphrase-title"
          className="pr-8 text-sm font-semibold text-ink-strong"
        >
          {mode === 'export' ? 'Cifrar copia' : 'Abrir copia cifrada'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
          {mode === 'export'
            ? 'Elige una contraseña. Sin ella no podrás restaurar la copia.'
            : 'Introduce la contraseña con la que se creó la copia.'}
        </p>

        <label
          htmlFor="backup-passphrase"
          className="mt-4 block text-xs font-medium text-ink-muted"
        >
          Contraseña
        </label>
        <div className="relative mt-1.5">
          <input
            ref={inputRef}
            id="backup-passphrase"
            type={showPassphrase ? 'text' : 'password'}
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
            autoComplete="new-password"
            spellCheck={false}
            className="w-full rounded-2xl border border-line bg-canvas/70 py-3 pl-3.5 pr-11 text-sm text-ink outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
          />
          <button
            type="button"
            onClick={() => setShowPassphrase((value) => !value)}
            aria-label={showPassphrase ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition hover:bg-surface-raised hover:text-ink-bright"
          >
            {showPassphrase ? (
              <Icon.EyeOff className="size-4" />
            ) : (
              <Icon.Eye className="size-4" />
            )}
          </button>
        </div>

        {mode === 'export' && (
          <>
            <label
              htmlFor="backup-passphrase-confirm"
              className="mt-3 block text-xs font-medium text-ink-muted"
            >
              Repetir contraseña
            </label>
            <input
              id="backup-passphrase-confirm"
              type={showPassphrase ? 'text' : 'password'}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              spellCheck={false}
              className="mt-1.5 w-full rounded-2xl border border-line bg-canvas/70 px-3.5 py-3 text-sm text-ink outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
            />
            {mismatched && (
              <p className="mt-1 text-[11px] text-danger">Las contraseñas no coinciden.</p>
            )}
          </>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-2xl border border-line px-3 py-2.5 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink-bright disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={disabled}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand px-3 py-2.5 text-xs font-semibold text-ink-bright transition hover:bg-brand-bright active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon.Key className="size-4" />
            {busy ? 'Un momento…' : mode === 'export' ? 'Cifrar y descargar' : 'Importar'}
          </button>
        </div>
      </form>
    </div>
  )
}
