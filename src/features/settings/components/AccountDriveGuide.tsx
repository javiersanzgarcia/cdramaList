import type React from 'react'

export const AccountDriveGuide: React.FC = () => {
  return (
    <details className="mt-3 rounded-2xl border border-line bg-canvas/50 p-3 text-xs text-ink-muted">
      <summary className="cursor-pointer select-none font-medium text-ink-soft">
        Cómo activar Google Drive (5 minutos)
      </summary>
      <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
        <li>
          En{' '}
          <a
            href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand-soft underline decoration-brand-soft/30 underline-offset-2"
          >
            Google Cloud
          </a>
          , activa la <span className="text-ink-strong">Google Drive API</span>.
        </li>
        <li>
          En la pantalla de consentimiento OAuth, añade el permiso{' '}
          <code className="rounded bg-surface-raised px-1 py-0.5 text-[10px] text-ink-soft">
            https://www.googleapis.com/auth/drive.appdata
          </code>
          .
        </li>
        <li>Añade tu correo como usuario de prueba mientras la app esté en modo pruebas.</li>
        <li>
          Usa el mismo <span className="text-ink-strong">Client ID</span> de tipo «Aplicación
          web» que ya utiliza la app.
        </li>
      </ol>
    </details>
  )
}
