import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Home: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.8V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.8" />
    </Svg>
  )
}
