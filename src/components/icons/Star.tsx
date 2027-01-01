import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Star: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props} fill="currentColor" stroke="none">
      <path d="M12 2.6l2.9 5.9 6.5 1-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-1L12 2.6Z" />
    </Svg>
  )
}
