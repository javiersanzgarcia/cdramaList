import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const LinkIcon: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M10 13a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7" />
      <path d="M14 11a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7" />
    </Svg>
  )
}
