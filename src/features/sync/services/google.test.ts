import { afterEach, describe, expect, it, vi } from 'vitest'

import { DriveError } from '@/features/sync/services/drive'
import {
  canOpenGooglePopup,
  resolveAccessToken,
  tokenIsValid
} from '@/features/sync/services/google'

type TokenCallback = (response: {
  access_token?: string
  expires_in?: number | string
  error?: string
  error_description?: string
}) => void

function stubGoogleIdentity(respond: (callback: TokenCallback) => void) {
  const requestAccessToken = vi.fn()
  const initTokenClient = vi.fn((options: { callback: TokenCallback }) => {
    respond(options.callback)
    return { requestAccessToken }
  })

  Object.defineProperty(window, 'google', {
    configurable: true,
    writable: true,
    value: {
      accounts: {
        oauth2: {
          initTokenClient,
          revoke: vi.fn()
        }
      }
    }
  })

  return { requestAccessToken, initTokenClient }
}

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(window, 'google')
  Reflect.deleteProperty(navigator, 'userActivation')
  window.localStorage.clear()
})

describe('tokenIsValid', () => {
  it('distinguishes un token vigente de uno caducado', () => {
    expect(tokenIsValid({ token: 'abc', expiresAt: Date.now() + 60_000 })).toBe(true)
    expect(tokenIsValid({ token: 'abc', expiresAt: Date.now() - 1 })).toBe(false)
    expect(tokenIsValid(null)).toBe(false)
  })
})

describe('canOpenGooglePopup', () => {
  it('detecta que no hay gesto del usuario al arrancar', () => {
    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { isActive: false }
    })
    expect(canOpenGooglePopup()).toBe(false)

    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { isActive: true }
    })
    expect(canOpenGooglePopup()).toBe(true)
  })
})

describe('resolveAccessToken', () => {
  it('reutiliza el token en memoria sin llamar a Google', async () => {
    window.localStorage.setItem(
      'cdramalist:driveToken',
      JSON.stringify({ token: 'guardado', expiresAt: Date.now() + 60_000 })
    )
    const { requestAccessToken } = stubGoogleIdentity(() => undefined)

    const token = await resolveAccessToken('cliente', 'none', {
      token: 'memoria',
      expiresAt: Date.now() + 60_000
    })

    expect(token.token).toBe('memoria')
    expect(requestAccessToken).not.toHaveBeenCalled()
  })

  it('no reutiliza un token persistido en localStorage', async () => {
    window.localStorage.setItem(
      'cdramalist:driveToken',
      JSON.stringify({ token: 'guardado', expiresAt: Date.now() + 60_000 })
    )
    const { requestAccessToken } = stubGoogleIdentity((callback) => {
      callback({ access_token: 'fresco', expires_in: 3600 })
    })

    const token = await resolveAccessToken('cliente', 'none')

    expect(requestAccessToken).toHaveBeenCalledWith({ prompt: 'none' })
    expect(token.token).toBe('fresco')
  })

  it('renueva en silencio con prompt none cuando no hay token', async () => {
    const { requestAccessToken } = stubGoogleIdentity((callback) => {
      callback({ access_token: 'fresco', expires_in: 3600 })
    })

    const token = await resolveAccessToken('cliente', 'none')

    expect(requestAccessToken).toHaveBeenCalledWith({ prompt: 'none' })
    expect(token.token).toBe('fresco')
    expect(token.expiresAt).toBeGreaterThan(Date.now())
  })

  it('intenta la renovación silenciosa aunque no haya gesto del usuario', async () => {
    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { isActive: false }
    })
    const { requestAccessToken } = stubGoogleIdentity((callback) => {
      callback({ access_token: 'fresco', expires_in: 3600 })
    })

    const token = await resolveAccessToken('cliente', 'none')

    expect(requestAccessToken).toHaveBeenCalledWith({ prompt: 'none' })
    expect(token.token).toBe('fresco')
  })

  it('avisa de reconexión si la renovación silenciosa falla', async () => {
    stubGoogleIdentity((callback) => {
      callback({ error: 'interaction_required' })
    })

    try {
      await resolveAccessToken('cliente', 'none')
      throw new Error('Debería haber fallado')
    } catch (cause) {
      expect(cause).toBeInstanceOf(DriveError)
      expect((cause as DriveError).code).toBe('auth')
    }
  })
})
