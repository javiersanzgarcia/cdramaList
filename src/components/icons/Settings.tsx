import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Settings: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
      <circle cx="8" cy="18" r="2" fill="currentColor" stroke="none" />
    </Svg>
  )
}
