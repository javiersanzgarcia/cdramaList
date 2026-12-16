import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SeriesPartsList } from '@/features/series/components/SeriesPartsList'
import type { Series } from '@/features/series/types'

function makeSeries(parts: Series['parts']): Series {
  return {
    id: 's1',
    title: 'Drama',
    aliases: [],
    channelTitle: 'Canal',
    parts,
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1
  }
}

describe('SeriesPartsList', () => {
  it('quita partes no disponibles en lote tras confirmar', async () => {
    const onRemoveUnavailableParts = vi.fn()
    const user = userEvent.setup()
    const series = makeSeries([
      {
        videoId: 'a',
        title: 'Parte 1',
        channelId: 'c',
        channelTitle: 'Canal',
        thumbnail: '',
        publishedAt: '2026-01-01',
        addedAt: 1,
        unavailable: true
      },
      {
        videoId: 'b',
        title: 'Parte 2',
        channelId: 'c',
        channelTitle: 'Canal',
        thumbnail: '',
        publishedAt: '2026-01-02',
        addedAt: 2
      }
    ])

    render(
      <SeriesPartsList
        series={series}
        onPlay={vi.fn()}
        onSetWatched={vi.fn()}
        onMovePart={vi.fn()}
        onRemovePart={vi.fn()}
        onRemoveUnavailableParts={onRemoveUnavailableParts}
        onAddParts={vi.fn()}
      />
    )

    expect(screen.getByText(/Hay 1 parte no disponible en YouTube/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Quitar parte no disponible' }))
    expect(onRemoveUnavailableParts).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Confirmar quitar 1 parte' })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Confirmar quitar 1 parte' }))
    expect(onRemoveUnavailableParts).toHaveBeenCalledWith('s1')
  })
})
