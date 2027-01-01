import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Download: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  )
}
