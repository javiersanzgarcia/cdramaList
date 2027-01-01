import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const CloudOff: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M3 3l18 18" />
      <path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95 6 6 0 0 1 2.2-2.6" />
      <path d="M10.3 5.2A6 6 0 0 1 17.8 8.6 4 4 0 0 1 18.5 16" />
      <path d="M7 18.5h9" />
    </Svg>
  )
}
