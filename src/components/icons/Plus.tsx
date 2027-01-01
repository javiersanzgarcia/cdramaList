import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const Plus: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}
