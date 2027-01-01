import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Upload: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  )
}
