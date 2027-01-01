import { SeriesCard } from '@/features/library/components/SeriesCard'
import { SeriesListRow } from '@/features/library/components/SeriesListRow'

import type React from 'react'
import type { Series } from '@/features/series/types'
import type { Tag } from '@/features/tags/types'
import type { LibraryViewMode } from '@/features/library/types'

interface LibrarySeriesGridProps {
  viewMode: LibraryViewMode
  items: Series[]
  tags: Tag[]
  onOpen: (series: Series) => void
  onContinue: (series: Series) => void
  onToggleFavorite: (id: string) => void
}

export const LibrarySeriesGrid: React.FC<LibrarySeriesGridProps> = ({
  viewMode,
  items,
  tags,
  onOpen,
  onContinue,
  onToggleFavorite
}) => {
  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <SeriesCard
            key={item.id}
            series={item}
            tags={tags}
            onOpen={onOpen}
            onContinue={onContinue}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    )
  }

  return (
    <div className={viewMode === 'table' ? 'space-y-1' : 'space-y-2'}>
      {items.map((item) => (
        <SeriesListRow
          key={item.id}
          series={item}
          table={viewMode === 'table'}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  )
}
