import { useCallback, useEffect, useRef } from 'react'
import {
  fetchGoogleUserInfo,
  resolveAccessToken,
  revokeGoogleToken,
  tokenIsValid
} from '@/features/sync/services/google'
import { DriveError } from '@/features/sync/services/drive'
import type {
  AccessToken,
  DrivePersistenceState,
  GoogleUser
} from '@/features/sync/types'
import { useAppStore } from '@/store/appStore'

interface UseDriveAuthOptions {
  clientId: string
  onUser: (user: GoogleUser | null) => void
  saveState: (patch: Partial<DrivePersistenceState>) => void
}

export function useDriveAuth({
  clientId,
  onUser,
  saveState
}: UseDriveAuthOptions) {
  const tokenRef = useRef<AccessToken | null>(null)
  const tokenPromiseRef = useRef<Promise<AccessToken> | null>(null)
  const connectedRef = useRef(false)
  const onUserRef = useRef(onUser)

  useEffect(() => {
    onUserRef.current = onUser
  }, [onUser])

  const getToken = useCallback(
    async (prompt: '' | 'none' | 'consent') => {
      if (!clientId) {
        throw new Error('Falta configurar el Client ID de Google.')
      }

      if (tokenRef.current && tokenIsValid(tokenRef.current)) {
        return tokenRef.current.token
      }

      if (tokenPromiseRef.current) {
        const pending = await tokenPromiseRef.current
        return pending.token
      }

      const request = resolveAccessToken(clientId, prompt, tokenRef.current)
      tokenPromiseRef.current = request

      try {
        const token = await request
        tokenRef.current = token
        return token.token
      } finally {
        tokenPromiseRef.current = null
      }
    },
    [clientId]
  )

  const authenticate = useCallback(
    async (prompt: '' | 'none' | 'consent') => {
      const token = await getToken(prompt)
      const user = await fetchGoogleUserInfo(token)
      const expectedEmail = useAppStore.getState().drive.email
      if (expectedEmail && user.email && expectedEmail !== user.email) {
        throw new DriveError(
          'La cuenta de Google no coincide con la cuenta conectada. Vuelve a iniciar sesión con la cuenta correcta.',
          'auth'
        )
      }

      onUserRef.current(user)
      saveState({ enabled: true, email: user.email })
      connectedRef.current = true
      return token
    },
    [getToken, saveState]
  )

  const clearAuthentication = useCallback(() => {
    tokenRef.current = null
    tokenPromiseRef.current = null
    connectedRef.current = false
    onUserRef.current(null)
  }, [])

  const revokeCurrentToken = useCallback(() => {
    const token = tokenRef.current?.token
    if (token) revokeGoogleToken(token)
    clearAuthentication()
  }, [clearAuthentication])

  return {
    connectedRef,
    tokenRef,
    getToken,
    authenticate,
    clearAuthentication,
    revokeCurrentToken
  }
}
