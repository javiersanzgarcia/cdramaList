import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const ChevronDown: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m5 9 7 7 7-7" />
    </Svg>
  )
}
