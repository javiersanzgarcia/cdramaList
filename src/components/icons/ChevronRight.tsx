import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const ChevronRight: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m9 5 7 7-7 7" />
    </Svg>
  )
}
