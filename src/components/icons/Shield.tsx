import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Shield: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  )
}
