import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Bookmark: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" />
    </Svg>
  )
}
