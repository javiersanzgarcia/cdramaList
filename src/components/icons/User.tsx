import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const User: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Svg>
  )
}
