import { render, screen } from '@testing-library/react'

import { HomeIntro } from '@/features/library/components/HomeIntro'
import { useAppStore } from '@/store/appStore'

const props = {
  query: '',
  filter: 'all' as const,
  onQueryChange: vi.fn(),
  onFilterChange: vi.fn(),
  onAdd: vi.fn(),
  onOpenSettings: vi.fn()
}

describe('HomeIntro', () => {
  afterEach(() => {
    useAppStore.setState({ apiKeyOverride: '' })
  })

  it('no muestra el aviso de clave cuando YouTube está configurado', () => {
    useAppStore.setState({ apiKeyOverride: 'test-key' })
    render(<HomeIntro {...props} />)

    expect(
      screen.queryByText(
        'Configura tu clave de YouTube para encontrar partes automáticamente.'
      )
    ).not.toBeInTheDocument()
  })
})
