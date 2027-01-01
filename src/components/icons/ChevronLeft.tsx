import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const ChevronLeft: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m15 5-7 7 7 7" />
    </Svg>
  )
}
