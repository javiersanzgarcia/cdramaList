import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Photo: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m5 17.5 4.3-4.3 3.4 3.4 2.6-2.6L20 17.5" />
    </Svg>
  )
}
