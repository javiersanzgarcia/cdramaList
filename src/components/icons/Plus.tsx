import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Plus: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}
