import { Svg, type IconProps } from '@/components/icons/base'

import type React from 'react'

export const Info: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.8h.01" strokeWidth={2.4} />
    </Svg>
  )
}
