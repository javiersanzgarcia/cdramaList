import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Search: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Svg>
  )
}
