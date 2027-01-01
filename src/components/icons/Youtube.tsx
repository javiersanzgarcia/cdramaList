import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Youtube: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" stroke="none" />
    </Svg>
  )
}
