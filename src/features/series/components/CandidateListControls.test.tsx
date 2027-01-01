import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { CandidateListControls } from '@/features/series/components/CandidateListControls'

describe('CandidateListControls', () => {
  it('muestra cuántos candidatos faltan y avisa al cargar más', async () => {
    const onLoadMore = vi.fn()
    const user = userEvent.setup()
    render(
      <CandidateListControls
        total={15}
        visibleCount={12}
        onlyThisChannel={false}
        onToggleOnlyThisChannel={vi.fn()}
        onLoadMore={onLoadMore}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Cargar 3 candidatos más' }))

    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('usa el singular cuando solo falta un candidato', () => {
    render(
      <CandidateListControls
        total={13}
        visibleCount={12}
        onlyThisChannel={false}
        onToggleOnlyThisChannel={vi.fn()}
        onLoadMore={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Cargar 1 candidato más' })).toBeInTheDocument()
  })

  it('permite alternar el filtro de canal', async () => {
    const onToggleOnlyThisChannel = vi.fn()
    const user = userEvent.setup()
    render(
      <CandidateListControls
        total={5}
        visibleCount={5}
        onlyThisChannel={false}
        onToggleOnlyThisChannel={onToggleOnlyThisChannel}
        onLoadMore={vi.fn()}
      />
    )

    const filter = screen.getByRole('button', { name: 'Solo este canal' })
    await user.click(filter)

    expect(onToggleOnlyThisChannel).toHaveBeenCalledTimes(1)
  })
})
