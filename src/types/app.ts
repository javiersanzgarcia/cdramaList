import type { useAppController } from '@/hooks/useAppController'

export type Tab = 'home' | 'list' | 'settings'

export interface PlayerState {
  seriesId: string
  index: number
}

/** Contrato público del controlador principal de la app. */
export type AppController = ReturnType<typeof useAppController>
