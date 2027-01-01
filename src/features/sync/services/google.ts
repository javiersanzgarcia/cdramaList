import { DriveError } from '@/features/sync/services/drive'
import { t } from '@/i18n'
import {
  GOOGLE_DRIVE_SCOPES,
  GOOGLE_SCRIPT_SRC,
  GOOGLE_SCRIPT_TIMEOUT_MS,
  GOOGLE_TOKEN_DEFAULT_LIFETIME_S,
  GOOGLE_TOKEN_EXPIRY_MARGIN_S,
  GOOGLE_USERINFO_URL
} from '@/features/sync/services/constants'

import type { AccessToken, GoogleUser } from '@/features/sync/types'

interface GoogleTokenResponse {
  access_token?: string
  expires_in?: number | string
  error?: string
  error_description?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrides?: {
    prompt?: '' | 'none' | 'consent' | 'select_account'
  }) => void
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (options: {
    client_id: string
    scope: string
    callback: (response: GoogleTokenResponse) => void
    error_callback?: (error: { type: string; message: string }) => void
    ux_mode?: 'popup' | 'redirect'
  }) => GoogleTokenClient
  revoke: (token: string, done?: () => void) => void
}

interface GoogleNamespace {
  accounts: {
    oauth2?: GoogleAccountsOAuth2
  }
}

declare global {
  interface Window {
    google?: GoogleNamespace
  }
}

let scriptPromise: Promise<GoogleNamespace> | null = null

export function loadGoogleIdentity(): Promise<GoogleNamespace> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google)
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<GoogleNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error(t('sync.google.script_timeout')))
    }, GOOGLE_SCRIPT_TIMEOUT_MS)

    const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity]')

    function finish() {
      window.clearTimeout(timeout)
      if (window.google?.accounts?.oauth2) resolve(window.google)
      else reject(new Error(t('sync.google.init_failed')))
    }

    if (existing) {
      existing.addEventListener('load', finish, { once: true })
      existing.addEventListener(
        'error',
        () => {
          window.clearTimeout(timeout)
          reject(new Error(t('sync.google.script_load_failed')))
        },
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.dataset.googleIdentity = 'true'
    script.addEventListener('load', finish, { once: true })
    script.addEventListener(
      'error',
      () => {
        window.clearTimeout(timeout)
        reject(new Error(t('sync.google.script_load_failed')))
      },
      { once: true }
    )
    document.head.appendChild(script)
  }).catch((error: unknown) => {
    scriptPromise = null
    throw error
  })

  return scriptPromise
}

export function tokenIsValid(token: AccessToken | null, now = Date.now()): boolean {
  return Boolean(token && typeof token.token === 'string' && now < token.expiresAt)
}

export function canOpenGooglePopup(): boolean {
  const activation = navigator.userActivation
  return !activation || activation.isActive
}

export async function requestDriveToken(
  clientId: string,
  prompt: '' | 'none' | 'consent' = ''
): Promise<AccessToken> {
  const google = await loadGoogleIdentity()
  const oauth2 = google.accounts.oauth2

  if (!oauth2) {
    throw new Error(t('sync.google.oauth2_unavailable'))
  }

  return new Promise<AccessToken>((resolve, reject) => {
    let settled = false

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_DRIVE_SCOPES,
      callback: (response) => {
        if (settled) return
        settled = true

        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ?? response.error ?? t('sync.google.authorize_failed')
            )
          )
          return
        }

        const expiresIn = Number(response.expires_in)
        const lifetime = Number.isFinite(expiresIn)
          ? Math.max(expiresIn - GOOGLE_TOKEN_EXPIRY_MARGIN_S, GOOGLE_TOKEN_EXPIRY_MARGIN_S)
          : GOOGLE_TOKEN_DEFAULT_LIFETIME_S

        resolve({
          token: response.access_token,
          expiresAt: Date.now() + lifetime * 1_000
        })
      },
      error_callback: (error) => {
        if (settled) return
        settled = true
        reject(new Error(error.message || t('sync.google.authorize_retry')))
      }
    })

    client.requestAccessToken({ prompt })
  })
}

export async function resolveAccessToken(
  clientId: string,
  prompt: '' | 'none' | 'consent',
  current: AccessToken | null = null
): Promise<AccessToken> {
  if (current && tokenIsValid(current)) return current

  if (prompt === 'none') {
    try {
      return await requestDriveToken(clientId, 'none')
    } catch (cause) {
      throw new DriveError(
        cause instanceof Error && cause.message
          ? `No se pudo renovar la sesión de Google Drive: ${cause.message}. Vuelve a conectar para reanudar la sincronización.`
          : t('sync.google.session_expired'),
        'auth'
      )
    }
  }

  return requestDriveToken(clientId, prompt)
}

export async function fetchGoogleUserInfo(token: string): Promise<GoogleUser> {
  let response: Response

  try {
    response = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store'
    })
  } catch (error) {
    console.warn('[cdramalist]', error)
    throw new Error(t('sync.google.connection_error'))
  }

  if (!response.ok) {
    throw new Error(t('sync.google.account_read_error'))
  }

  const data = (await response.json()) as {
    sub?: string
    name?: string
    email?: string
    picture?: string
  }

  if (!data.sub || !data.email) {
    throw new Error(t('sync.google.account_data_missing'))
  }

  return {
    sub: data.sub,
    name: data.name || data.email.split('@')[0],
    email: data.email,
    picture: data.picture
  }
}

export function revokeGoogleToken(token: string): void {
  try {
    window.google?.accounts.oauth2?.revoke(token, () => undefined)
  } catch (error) {
    console.warn('[cdramalist]', error)
  }
}

export function sanitizeGoogleUser(value: unknown): GoogleUser | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>

  if (typeof item.sub !== 'string' || typeof item.email !== 'string') return null

  return {
    sub: item.sub,
    email: item.email,
    name: typeof item.name === 'string' && item.name ? item.name : item.email,
    picture: typeof item.picture === 'string' ? item.picture : undefined
  }
}
