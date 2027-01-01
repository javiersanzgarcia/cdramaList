import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Key: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="7.5" cy="15.5" r="3.5" />
      <path d="m10 13 8.5-8.5M15 8l2 2M17.5 5.5l2 2" />
    </Svg>
  )
}
