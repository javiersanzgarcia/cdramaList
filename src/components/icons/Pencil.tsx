import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Pencil: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m13.5 6.5 3 3" />
    </Svg>
  )
}
