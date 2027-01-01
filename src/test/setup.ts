import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'

import { clearYouTubeCache } from '@/features/discovery/services/youtubeCache'

beforeEach(() => {
  clearYouTubeCache()
})
