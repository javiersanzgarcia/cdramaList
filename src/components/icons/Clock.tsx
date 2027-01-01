import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Clock: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  )
}
