import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useDialogFocus } from '@/hooks/useDialogFocus'

interface HarnessProps {
  active?: boolean
}

function Harness({ active = true }: HarnessProps) {
  const [open, setOpen] = useState(false)
  const dialogRef = useDialogFocus<HTMLDivElement>({ active: open && active })

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Diálogo de prueba"
        >
          <button type="button">Primero</button>
          <button type="button">Segundo</button>
          <button type="button" onClick={() => setOpen(false)}>
            Cerrar
          </button>
        </div>
      )}
    </div>
  )
}

describe('useDialogFocus', () => {
  it('enfoca el primer control, atrapa Tab y restaura el foco al cerrar', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.click(trigger)

    const first = screen.getByRole('button', { name: 'Primero' })
    const second = screen.getByRole('button', { name: 'Segundo' })
    const close = screen.getByRole('button', { name: 'Cerrar' })
    expect(first).toHaveFocus()

    await user.tab()
    expect(second).toHaveFocus()

    await user.tab()
    expect(close).toHaveFocus()

    await user.tab()
    expect(first).toHaveFocus()

    await user.tab({ shift: true })
    expect(close).toHaveFocus()

    await user.click(close)
    expect(trigger).toHaveFocus()
  })

  it('no atrapa el foco cuando está inactivo', async () => {
    const user = userEvent.setup()
    render(<Harness active={false} />)

    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.click(trigger)
    expect(trigger).toHaveFocus()

    const first = screen.getByRole('button', { name: 'Primero' })
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab' })
    expect(first).not.toHaveFocus()
  })
})
