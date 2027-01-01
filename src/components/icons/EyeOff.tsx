import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const EyeOff: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6c.45-.08.92-.12 1.4-.12 6 0 9.5 6.12 9.5 6.12a17 17 0 0 1-2.1 2.82" />
      <path d="M6.4 6.8A16.8 16.8 0 0 0 2.5 12S6 18.12 12 18.12c1.55 0 2.95-.4 4.18-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Svg>
  )
}
