import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ListView } from '@/features/library/components/ListView'

import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'

const tags: Tag[] = [
  { id: 'romance', name: 'Romance', createdAt: 1, updatedAt: 1 },
  { id: 'drama', name: 'Drama', createdAt: 1, updatedAt: 1 }
]

function makeSeries(overrides: Partial<Series> = {}): Series {
  return {
    id: 's1',
    title: 'Serie de prueba',
    aliases: [],
    channelTitle: 'Canal',
    parts: [{ videoId: 'a', title: 'Parte 1', addedAt: 1 }],
    watched: [],
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

const completed = makeSeries({
  id: 'completed',
  title: 'Completada de referencia',
  parts: [
    { videoId: 'c1', title: 'Parte 1', addedAt: 1 },
    { videoId: 'c2', title: 'Parte 2', addedAt: 2 }
  ],
  watched: ['c1', 'c2'],
  tagIds: ['romance', 'drama']
})

const multiChapter = makeSeries({
  id: 'multi',
  title: 'Pendiente con varios capítulos',
  parts: [
    { videoId: 'm1', title: 'Parte 1', addedAt: 3 },
    { videoId: 'm2', title: 'Parte 2', addedAt: 4 }
  ],
  tagIds: ['romance']
})

const singleChapter = makeSeries({
  id: 'single',
  title: 'Pendiente de un capítulo',
  tagIds: ['romance', 'drama']
})

function renderListView() {
  return render(
    <ListView
      header={<div>Cabecera</div>}
      series={[completed, multiChapter, singleChapter]}
      tags={tags}
      tagFilter="all"
      listFilter="all"
      query=""
      onQueryChange={vi.fn()}
      sort="recent"
      onSortChange={vi.fn()}
      onTagFilterChange={vi.fn()}
      onListFilterChange={vi.fn()}
      onManageTags={vi.fn()}
      onOpen={vi.fn()}
      onPlay={vi.fn()}
      onToggleFavorite={vi.fn()}
      onAdd={vi.fn()}
      newChapterSeriesIds={[]}
    />
  )
}

describe('ListView suggestions', () => {
  it('permite colapsar y expandir el bloque de sugerencias sin perder las series del listado', async () => {
    const user = userEvent.setup()
    renderListView()

    const toggle = screen.getByRole('button', { name: 'Colapsar sugerencias' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Por Romance')).toBeInTheDocument()
    expect(screen.getByText('Por Romance, Drama')).toBeInTheDocument()
    expect(screen.getAllByText('Pendiente con varios capítulos')).toHaveLength(1)

    await user.click(toggle)

    expect(screen.getByRole('button', { name: 'Expandir sugerencias' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(screen.queryByText('Por Romance')).not.toBeInTheDocument()
    expect(screen.queryByText('Por Romance, Drama')).not.toBeInTheDocument()
    expect(screen.getAllByText('Pendiente con varios capítulos')).toHaveLength(1)
    expect(screen.getAllByText('Pendiente de un capítulo')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Expandir sugerencias' }))
    expect(screen.getByRole('button', { name: 'Colapsar sugerencias' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByText('Por Romance')).toBeInTheDocument()
  })
})
