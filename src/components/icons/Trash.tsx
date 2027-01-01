import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Trash: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
      <path d="M6.5 7 7.4 20a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </Svg>
  )
}
