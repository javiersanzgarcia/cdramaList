import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useMobileBackNavigation } from '@/hooks/useMobileBackNavigation'
import { APP_NAME, BUSY_HISTORY_KEY } from '@/utils/constants'

const OVERLAY_KEY = `${APP_NAME}Overlay`

type Props = Parameters<typeof useMobileBackNavigation>[0]

function options(overrides: Partial<Props> = {}): Props {
  return {
    selectedSeriesId: null,
    playerOpen: false,
    addOpen: false,
    accountOpen: false,
    tagManagerOpen: false,
    refreshing: false,
    closePlayer: vi.fn(),
    closeAdd: vi.fn(),
    closeSeries: vi.fn(),
    closeAccount: vi.fn(),
    closeTagManager: vi.fn(),
    ...overrides
  }
}

function render(props: Props) {
  return renderHook((value: Props) => useMobileBackNavigation(value), {
    initialProps: props
  })
}

describe('useMobileBackNavigation', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
  })

  it('añade una entrada al historial al abrir la ficha y la cierra con Atrás', async () => {
    const opts = options()
    const { rerender } = render(opts)

    expect(window.history.state).toBeNull()

    rerender({ ...opts, selectedSeriesId: 's1' })
    expect(window.history.state?.[OVERLAY_KEY]).toBe(1)

    await act(async () => {
      window.history.back()
      await waitFor(() => expect(opts.closeSeries).toHaveBeenCalledTimes(1))
    })
    expect(opts.closePlayer).not.toHaveBeenCalled()
  })

  it('cierra el reproductor antes que la ficha con pulsaciones sucesivas de Atrás', async () => {
    const opts = options({ selectedSeriesId: 's1' })
    const { rerender } = render(opts)

    rerender({ ...opts, playerOpen: true })

    await act(async () => {
      window.history.back()
      await waitFor(() => expect(opts.closePlayer).toHaveBeenCalledTimes(1))
    })
    expect(opts.closeSeries).not.toHaveBeenCalled()

    rerender({ ...opts, playerOpen: false })
    await act(async () => {
      window.history.back()
      await waitFor(() => expect(opts.closeSeries).toHaveBeenCalledTimes(1))
    })
    expect(window.history.state).toBeNull()
  })

  it('sincroniza el historial cuando se cierra la ficha desde un botón', async () => {
    const opts = options()
    const { rerender } = render(opts)

    rerender({ ...opts, addOpen: true })
    expect(window.history.state?.[OVERLAY_KEY]).toBe(1)

    rerender({ ...opts, addOpen: false })
    await waitFor(() => expect(window.history.state).toBeNull())
    expect(opts.closeAdd).not.toHaveBeenCalled()
  })

  it('no interfiere con la protección de refresco en curso', async () => {
    const opts = options({ selectedSeriesId: 's1', refreshing: true })
    render(opts)

    window.history.pushState({ [BUSY_HISTORY_KEY]: true }, '')
    await act(async () => {
      window.history.back()
      await waitFor(() => expect(window.history.state?.[BUSY_HISTORY_KEY]).toBe(true))
    })
    expect(opts.closeSeries).not.toHaveBeenCalled()
  })
})
