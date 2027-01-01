import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Play: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </Svg>
  )
}
