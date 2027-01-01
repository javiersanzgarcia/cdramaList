import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { SeriesRefreshPanel } from '@/features/series/components/SeriesRefreshPanel'
import { t } from '@/i18n'

import type { ChapterCandidate } from '@/features/discovery/types'
import type { Series } from '@/features/series/types'

const series: Series = {
  id: 'serie',
  title: 'Drama Coreano',
  aliases: [],
  channelId: 'canal',
  channelTitle: 'Canal',
  parts: [],
  watched: [],
  favorite: false,
  createdAt: 1,
  updatedAt: 1
}

const candidates: ChapterCandidate[] = Array.from({ length: 15 }, (_, index) => ({
  videoId: `video${index.toString().padStart(6, '0')}`,
  title: `Candidato ${index + 1}`,
  channelId: index < 2 ? 'canal' : 'otro',
  channelTitle: index < 2 ? 'Canal' : 'Otro canal',
  score: 50,
  matchedBy: 'title',
  source: index < 2 ? 'channel' : 'search'
}))

function renderPanel() {
  return render(
    <SeriesRefreshPanel
      series={series}
      semanticConfigured
      initialCandidates={candidates}
      onRefresh={vi.fn()}
      onAddCandidate={vi.fn()}
      onDiscardCandidate={vi.fn()}
    />
  )
}

describe('SeriesRefreshPanel', () => {
  it('muestra doce candidatos y permite cargar el resto', async () => {
    const user = userEvent.setup()
    renderPanel()

    expect(screen.getAllByText(/Candidato \d+/)).toHaveLength(12)

    await user.click(screen.getByRole('button', { name: 'Cargar 3 candidatos más' }))

    expect(screen.getAllByText(/Candidato \d+/)).toHaveLength(15)
  })

  it('filtra los candidatos que no son del canal', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole('button', { name: 'Solo este canal' }))

    expect(screen.getAllByText(/Candidato \d+/)).toHaveLength(2)
    expect(screen.getByText('Candidato 1')).toBeInTheDocument()
  })

  it('permite lanzar una búsqueda profunda bajo demanda', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn().mockResolvedValue({
      added: 0,
      candidates: [],
      totalCandidates: 0,
      parts: series.parts,
      warnings: [],
      synced: false
    })
    render(
      <SeriesRefreshPanel
        series={series}
        semanticConfigured
        onRefresh={onRefresh}
        onAddCandidate={vi.fn()}
        onDiscardCandidate={vi.fn()}
      />
    )

    await user.click(screen.getByRole('button', { name: t('series.refresh.deep_action') }))

    expect(onRefresh).toHaveBeenCalledWith(series, { deep: true })
  })
})
