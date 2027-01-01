import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const RotateCcw: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M3 12a9 9 0 1 0 2.6-6.4" />
      <path d="M3 4v5h5" />
    </Svg>
  )
}
