import type { Tag } from '@/features/tags/types'
import { autoTagIdsForTitle } from '@/features/tags/services/tags'

function makeTag(overrides: Partial<Tag> = {}): Tag {
  return {
    id: 't1',
    name: 'Cdrama',
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }
}

describe('autoTagIdsForTitle', () => {
  it('devuelve etiquetas cuyo nombre aparece en el título', () => {
    const tags = [makeTag({ id: 't1', name: 'Cdrama' }), makeTag({ id: 't2', name: 'Kdrama' })]

    expect(autoTagIdsForTitle('Mi Cdrama favorito', tags)).toEqual(['t1'])
  })

  it('ignora mayúsculas y acentos al comparar', () => {
    const tags = [makeTag({ id: 't1', name: 'Acción' })]

    expect(autoTagIdsForTitle('Drama de accion 2026', tags)).toEqual(['t1'])
  })

  it('no devuelve etiquetas borradas ni coincide con nombres vacíos', () => {
    const tags = [
      makeTag({ id: 't1', name: 'Cdrama', deletedAt: 10 }),
      makeTag({ id: 't2', name: '   ' })
    ]

    expect(autoTagIdsForTitle('Mi Cdrama favorito', tags)).toEqual([])
  })

  it('devuelve vacío cuando el título no contiene etiquetas', () => {
    const tags = [makeTag({ id: 't1', name: 'Kdrama' })]

    expect(autoTagIdsForTitle('Mi Cdrama favorito', tags)).toEqual([])
  })
})
