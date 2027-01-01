import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CandidateCard } from '@/features/series/components/CandidateCard'

import type { ChapterCandidate } from '@/features/discovery/types'

const candidate: ChapterCandidate = {
  videoId: 'sTLDCURbU98',
  title: '【Season2】 Ellos comían corteza y yo cultivaba en mi invernadero 🌱',
  channelTitle: 'Un nombre de canal muy largo que normalmente se recorta en la lista de candidatos',
  durationSeconds: 612,
  score: 75,
  matchedBy: 'title',
  source: 'comment',
  partNumber: 2
}

describe('CandidateCard', () => {
  it('muestra la duración del vídeo de forma visible y separada del canal', () => {
    render(
      <CandidateCard
        candidate={candidate}
        number="2"
        isFinal={false}
        adding={false}
        busy={false}
        onNumberChange={vi.fn()}
        onToggleFinal={vi.fn()}
        onAdd={vi.fn()}
        onDiscard={vi.fn()}
      />
    )

    expect(screen.getAllByText('10:12')).toHaveLength(2)
  })
})
