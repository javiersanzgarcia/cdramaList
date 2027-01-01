import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const RefreshCw: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
      <path d="M3 21v-5h5M21 3v5h-5" />
    </Svg>
  )
}
