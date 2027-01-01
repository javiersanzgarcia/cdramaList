import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Table: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 4v16" />
    </Svg>
  )
}
