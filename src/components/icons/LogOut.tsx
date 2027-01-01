import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const LogOut: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3" />
      <path d="M10 16l4-4-4-4" />
      <path d="M14 12H3" />
    </Svg>
  )
}
