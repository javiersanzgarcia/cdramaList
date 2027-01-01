import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const Check: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Svg>
  )
}
